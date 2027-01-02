import type { AccessTokenReason } from '../types.js'
import type {
  Notification,
  NotificationFilters,
  NotificationPage,
  NotificationsClient,
  NotificationsClientOptions,
  NotificationsEvent,
  Preferences,
  PreferencesUpdate
} from './types.js'

/** Longest wait between two attempts to open the stream */
export const MAX_RECONNECT_DELAY = 30000

/** Time a stream stays open before its session counts as healthy */
const HEALTHY_SESSION = 30000

export class NotificationsError extends Error {
  readonly status: number
  /** The `error` code of the service's answer, when it gives one */
  readonly code?: string

  constructor(path: string, status: number, code?: string) {
    super(`[twake-sdk] ${path} failed: ${status}${code ? ` ${code}` : ''}`)
    this.name = 'NotificationsError'
    this.status = status
    if (code !== undefined) this.code = code
  }
}

const errorCode = async (response: Response): Promise<string | undefined> => {
  try {
    const body: unknown = await response.json()
    return typeof body === 'object' &&
      body !== null &&
      'error' in body &&
      typeof body.error === 'string'
      ? body.error
      : undefined
  } catch {
    return undefined
  }
}

/** Longest unfinished line or frame kept before the stream is cut */
export const MAX_FRAME_LENGTH = 1024 * 1024

const parseEvent = (
  name: string,
  data: string[]
): NotificationsEvent | null => {
  if (data.length === 0) return null
  let value: unknown
  try {
    value = JSON.parse(data.join('\n'))
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  switch (name) {
    case 'notification.created':
    case 'notification.updated':
      return { type: name, notification: value as Notification }
    case 'unread_count':
      return typeof record.count === 'number'
        ? { type: name, count: record.count }
        : null
    default:
      return null
  }
}

// Reads the stream chunk by chunk, keeping only the unfinished line and the
// lines of the unfinished frame. A line ends with CRLF, LF or CR, even when a
// CRLF is cut between two chunks.
const createEventReader = (
  onEvent: (event: NotificationsEvent) => void
): ((text: string) => void) => {
  let line = ''
  let kept = 0
  let skipLF = false
  let name = 'message'
  let data: string[] = []

  const endLine = (): void => {
    if (line === '') {
      const event = parseEvent(name, data)
      name = 'message'
      data = []
      kept = 0
      if (event !== null) onEvent(event)
    } else if (line.startsWith('event:')) {
      name = line.slice(6).trim()
      kept += line.length
    } else if (line.startsWith('data:')) {
      data.push(line.slice(5).trimStart())
      kept += line.length
    }
    line = ''
  }

  return text => {
    for (const char of text) {
      if (char === '\n' && skipLF) {
        skipLF = false
        continue
      }
      skipLF = char === '\r'
      if (char === '\r' || char === '\n') {
        endLine()
        continue
      }
      line += char
      if (kept + line.length > MAX_FRAME_LENGTH) {
        throw new RangeError('[twake-sdk] stream frame too long')
      }
    }
  }
}

/**
 * The client of the notifications service of ADR 077, with the token of the
 * app that mounts the bar.
 */
export function createNotificationsClient(
  options: NotificationsClientOptions & {
    /** Milliseconds before the first attempt to reopen a closed stream */
    reconnectDelay?: number
  }
): NotificationsClient {
  const base = options.url.replace(/\/+$/, '')
  const firstDelay = options.reconnectDelay ?? 1000
  let token: string | null = null

  const tokenFor = async (
    reason: AccessTokenReason
  ): Promise<string | null> => {
    token = (await options.getAccessToken(reason))?.accessToken ?? null
    return token
  }

  // A refused token is asked again once, as the SDK does with the platform.
  const request = async (
    path: string,
    init: RequestInit = {},
    signal?: AbortSignal
  ): Promise<Response> => {
    const send = async (reason: AccessTokenReason): Promise<Response> => {
      const current =
        reason === 'init' && token !== null ? token : await tokenFor(reason)
      if (current === null) throw new NotificationsError(path, 401)
      const headers = new Headers(init.headers)
      headers.set('Authorization', `Bearer ${current}`)
      return fetch(new URL(`${base}${path}`), {
        ...init,
        headers,
        ...(signal !== undefined && { signal })
      })
    }
    let response = await send('init')
    if (response.status === 401) {
      await response.body?.cancel().catch(() => undefined)
      response = await send('expired')
    }
    if (!response.ok) {
      throw new NotificationsError(
        path,
        response.status,
        await errorCode(response)
      )
    }
    return response
  }

  const json = async <T>(path: string, init?: RequestInit): Promise<T> =>
    (await (await request(path, init)).json()) as T

  const post = async (path: string): Promise<void> => {
    await request(path, { method: 'POST' })
  }

  const notificationPath = (id: string, end: string): string =>
    `/notifications/${encodeURIComponent(id)}/${end}`

  return {
    list(filters: NotificationFilters = {}): Promise<NotificationPage> {
      const query = new URLSearchParams()
      for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined) query.set(key, String(value))
      }
      const search = query.toString()
      return json<NotificationPage>(
        `/notifications${search ? `?${search}` : ''}`
      )
    },
    async unreadCount(): Promise<number> {
      return (await json<{ count: number }>('/notifications/unread-count'))
        .count
    },
    markRead: id => post(notificationPath(id, 'read')),
    markUnread: id => post(notificationPath(id, 'unread')),
    archive: id => post(notificationPath(id, 'archive')),
    runAction: (id, action) =>
      json<Notification>(
        notificationPath(id, `actions/${encodeURIComponent(action)}`),
        { method: 'POST' }
      ),
    getPreferences: app =>
      json<Preferences>(
        `/preferences?${new URLSearchParams({ app }).toString()}`
      ),
    updatePreferences: (update: PreferencesUpdate) =>
      json<Preferences>('/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(update)
      }),
    subscribe(listener) {
      const controller = new AbortController()
      // Read with fetch rather than EventSource, so the token goes in a header.
      const notify = (event: NotificationsEvent): void => {
        if (controller.signal.aborted) return
        try {
          listener(event)
        } catch {
          // A broken subscriber must not cut the stream.
        }
      }
      const run = async (): Promise<void> => {
        let delay = firstDelay
        let opened = false
        while (!controller.signal.aborted) {
          let openedAt: number | null = null
          try {
            const response = await request('/stream', {}, controller.signal)
            const type = response.headers.get('content-type') ?? ''
            const mediaType = type.split(';')[0]?.trim().toLowerCase()
            if (response.body === null || mediaType !== 'text/event-stream') {
              await response.body?.cancel().catch(() => undefined)
              throw new Error('not an event stream')
            }
            openedAt = Date.now()
            if (opened) notify({ type: 'reconnected' })
            opened = true
            const reader = response.body?.getReader()
            const decoder = new TextDecoder()
            const read = createEventReader(notify)
            try {
              while (reader !== undefined) {
                const { value, done } = await reader.read()
                if (done) break
                read(decoder.decode(value, { stream: true }))
              }
            } finally {
              await reader?.cancel().catch(() => undefined)
            }
          } catch {
            // Closed, refused or cut: tried again after a growing delay.
          }
          if (controller.signal.aborted) return
          // The service sends an event as soon as a stream opens, so only the
          // time connected tells a healthy session.
          if (openedAt !== null && Date.now() - openedAt >= HEALTHY_SESSION) {
            delay = firstDelay
          }
          await new Promise<void>(resolve => {
            const stop = (): void => {
              clearTimeout(timer)
              resolve()
            }
            const timer = setTimeout(() => {
              controller.signal.removeEventListener('abort', stop)
              resolve()
            }, delay)
            controller.signal.addEventListener('abort', stop, { once: true })
          })
          delay = Math.min(delay * 2, MAX_RECONNECT_DELAY)
        }
      }
      void run()
      return () => {
        controller.abort()
      }
    }
  }
}
