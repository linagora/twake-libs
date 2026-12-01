import { logMessage } from './debug.js'
import {
  INTENT_METHOD,
  IntentError,
  READY_TIMEOUT,
  REQUEST_TIMEOUT,
  isMessage,
  isResponse,
  matchesIntent,
  toIntentError,
  type Message,
  type Notification
} from './protocol.js'

/** The stack client of cozy-client, or `sdk.stackClient` */
export interface IntentStackClient {
  fetchJSON(method: string, path: string, body?: unknown): Promise<unknown>
}

export interface IntentClientOptions {
  client: IntentStackClient
  /** Title of the frames, for screen readers */
  title?: string
}

export interface IntentRequestOptions {
  /** Aborting it sends `cancel` to the host and rejects with `cancelled` */
  signal?: AbortSignal
  /** Milliseconds a headless request may stay silent, 30s by default */
  timeout?: number
  /** The host showed the frame of the request */
  onShow?: () => void
  /** The host reports progress (an upload) */
  onProgress?: (data: unknown) => void
}

export interface IntentClient {
  /**
   * Has the app serving the action and type do it. Resolves with its result,
   * rejects with an `IntentError` (`cancelled` when the user dismissed it).
   */
  request<T = unknown>(
    action: string,
    type: string,
    data?: unknown,
    options?: IntentRequestOptions
  ): Promise<T>
  /** Removes the frames and rejects the pending requests */
  dispose(): void
}

/** Class of the `<dialog>` holding a frame, for the callers' CSS */
export const INTENT_DIALOG_CLASS = 'twake-intent-dialog'

const STYLE_ID = 'twake-intent-style'
// :where() keeps the specificity at zero: any rule of the caller wins
const STYLE = `
:where(dialog.${INTENT_DIALOG_CLASS}) {
  width: min(90vw, 1000px);
  height: min(90vh, 750px);
  max-width: 100vw;
  max-height: 100vh;
  padding: 0;
  border: none;
  border-radius: 8px;
  overflow: hidden;
}
:where(dialog.${INTENT_DIALOG_CLASS}) iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: none;
}
@media (max-width: 768px) {
  :where(dialog.${INTENT_DIALOG_CLASS}) {
    width: 100vw;
    height: 100vh;
    border-radius: 0;
  }
}
`

interface ChannelAttributes {
  client: string
  clientSlug: string
  service: { slug: string; href: string }
  intents: { action: string; type: string }[]
}

interface Pending {
  id: number
  action: string
  type: string
  data: unknown
  options: IntentRequestOptions
  resolve: (result: unknown) => void
  reject: (error: IntentError) => void
  isSent: boolean
  isShown: boolean
  timer: ReturnType<typeof setTimeout> | null
  onAbort: (() => void) | null
}

interface Channel {
  slug: string
  origin: string
  intents: { action: string; type: string }[]
  dialog: HTMLDialogElement
  iframe: HTMLIFrameElement
  isReady: boolean
  readyTimer: ReturnType<typeof setTimeout> | null
  pending: Map<number, Pending>
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

/** The origin of the host: https, http only on a local machine */
function readHostOrigin(href: string): string {
  const url = new URL(href)
  const isSafe =
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname))
  if (!isSafe) throw new IntentError('failed', `Unsafe intents host: ${href}`)
  return url.origin
}

function readStackError(error: unknown): IntentError | null {
  if (typeof error !== 'object' || error === null) return null
  const reason = (error as { reason?: unknown }).reason
  if (typeof reason !== 'object' || reason === null) return null
  const errors = (reason as { errors?: unknown }).errors
  const first: unknown = Array.isArray(errors) ? errors[0] : null
  if (typeof first !== 'object' || first === null) return null
  const { code, detail, meta } = first as {
    code?: unknown
    detail?: unknown
    meta?: { availableApps?: { slug: string; name: string }[] }
  }
  const message = typeof detail === 'string' ? detail : 'No intent service'
  if (code === 'no_service') {
    return new IntentError('no_service', message, meta?.availableApps ?? [])
  }
  if (code === 'no_intents_host') {
    return new IntentError('no_intents_host', message)
  }
  return null
}

/**
 * The client half of intents V2: one frame per service app, opened by the
 * first intent to that app and kept for the page. Each frame sits in a
 * closed `<dialog>` on `body`, shown as a modal when the host asks.
 */
export function createIntentClient(options: IntentClientOptions): IntentClient {
  const { client } = options
  const channels: Channel[] = []
  // Channels being opened, by action and type: concurrent requests share one
  const opening = new Map<string, Promise<Channel>>()
  let nextId = 1
  let isDisposed = false

  const post = (channel: Channel, message: Message): void => {
    logMessage('client', 'sent', channel.origin, message)
    channel.iframe.contentWindow?.postMessage(message, channel.origin)
  }

  const clearTimer = (pending: Pending): void => {
    if (pending.timer !== null) clearTimeout(pending.timer)
    pending.timer = null
  }

  const settle = (channel: Channel, pending: Pending): void => {
    clearTimer(pending)
    if (pending.onAbort) {
      pending.options.signal?.removeEventListener('abort', pending.onAbort)
    }
    channel.pending.delete(pending.id)
    if (pending.isShown) {
      // The next request starts with the size the callers' CSS gives
      channel.dialog.style.width = ''
      channel.dialog.style.height = ''
      if (channel.dialog.open) channel.dialog.close()
    }
  }

  const closeChannel = (channel: Channel, reason: string): void => {
    const index = channels.indexOf(channel)
    if (index >= 0) channels.splice(index, 1)
    if (channel.readyTimer !== null) clearTimeout(channel.readyTimer)
    for (const pending of [...channel.pending.values()]) {
      settle(channel, pending)
      pending.reject(new IntentError('channel_closed', reason))
    }
    channel.dialog.remove()
  }

  // A headless request fails once silent for too long; a shown one waits for the user
  const armTimer = (channel: Channel, pending: Pending): void => {
    clearTimer(pending)
    if (pending.isShown) return
    pending.timer = setTimeout(() => {
      post(channel, {
        jsonrpc: '2.0',
        method: 'cancel',
        params: { id: pending.id }
      })
      settle(channel, pending)
      pending.reject(new IntentError('timeout', 'The intent got no answer'))
    }, pending.options.timeout ?? REQUEST_TIMEOUT)
  }

  const send = (channel: Channel, pending: Pending): void => {
    pending.isSent = true
    post(channel, {
      jsonrpc: '2.0',
      id: pending.id,
      method: INTENT_METHOD,
      params: { action: pending.action, type: pending.type, data: pending.data }
    })
    armTimer(channel, pending)
  }

  const handleNotification = (
    channel: Channel,
    message: Notification
  ): void => {
    switch (message.method) {
      case 'ready':
        if (channel.isReady) return
        channel.isReady = true
        if (channel.readyTimer !== null) clearTimeout(channel.readyTimer)
        channel.readyTimer = null
        for (const pending of channel.pending.values()) send(channel, pending)
        return
      case 'show': {
        const pending = channel.pending.get(message.params.id)
        // Honoured only while the request is pending
        if (!pending) return
        pending.isShown = true
        clearTimer(pending)
        if (!channel.dialog.open) channel.dialog.showModal()
        pending.options.onShow?.()
        return
      }
      case 'resize': {
        const pending = channel.pending.get(message.params.id)
        if (!pending?.isShown) return
        const { width, height } = message.params
        if (typeof width === 'number') channel.dialog.style.width = `${width}px`
        if (typeof height === 'number') {
          channel.dialog.style.height = `${height}px`
        }
        return
      }
      case 'progress': {
        const pending = channel.pending.get(message.params.id)
        if (!pending) return
        armTimer(channel, pending)
        pending.options.onProgress?.(message.params.data)
        return
      }
      case 'closed':
        closeChannel(channel, 'The intents host went away')
        return
      default:
        return
    }
  }

  const onMessage = (event: MessageEvent): void => {
    const channel = channels.find(
      candidate =>
        event.source === candidate.iframe.contentWindow &&
        event.origin === candidate.origin
    )
    if (!isMessage(event.data)) return
    if (!channel) {
      logMessage('client', 'ignored', event.origin, event.data)
      return
    }
    const message = event.data
    logMessage('client', 'received', event.origin, message)
    if (isResponse(message)) {
      const pending = channel.pending.get(message.id)
      if (!pending) return
      settle(channel, pending)
      if ('error' in message) pending.reject(toIntentError(message.error))
      else pending.resolve(message.result)
      return
    }
    if ('method' in message && !('id' in message)) {
      handleNotification(channel, message)
    }
  }

  const ensureStyle = (): void => {
    if (document.getElementById(STYLE_ID)) return
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = STYLE
    document.head.appendChild(style)
  }

  const mount = (attributes: ChannelAttributes): Channel => {
    const origin = readHostOrigin(attributes.service.href)
    ensureStyle()
    const dialog = document.createElement('dialog')
    dialog.classList.add(INTENT_DIALOG_CLASS)
    dialog.dataset.service = attributes.service.slug
    const iframe = document.createElement('iframe')
    iframe.setAttribute('src', attributes.service.href)
    iframe.setAttribute('allow', 'clipboard-write')
    if (options.title) iframe.setAttribute('title', options.title)
    dialog.appendChild(iframe)
    const channel: Channel = {
      slug: attributes.service.slug,
      origin,
      intents: attributes.intents,
      dialog,
      iframe,
      isReady: false,
      readyTimer: null,
      pending: new Map()
    }
    // Escape and the backdrop dismiss the request on screen: the host answers it
    const dismiss = (): void => {
      for (const pending of channel.pending.values()) {
        if (!pending.isShown) continue
        post(channel, {
          jsonrpc: '2.0',
          method: 'cancel',
          params: { id: pending.id }
        })
      }
    }
    dialog.addEventListener('cancel', event => {
      event.preventDefault()
      dismiss()
    })
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dismiss()
    })
    // The browser may close it despite preventDefault (Escape pressed twice)
    dialog.addEventListener('close', dismiss)
    channel.readyTimer = setTimeout(() => {
      closeChannel(channel, 'The intents host did not get ready')
    }, READY_TIMEOUT)
    document.body.appendChild(dialog)
    channels.push(channel)
    return channel
  }

  const findChannel = (action: string, type: string): Channel | undefined =>
    channels.find(channel =>
      channel.intents.some(declared => matchesIntent(declared, action, type))
    )

  const openChannel = async (
    action: string,
    type: string
  ): Promise<Channel> => {
    let attributes: ChannelAttributes
    try {
      const response = (await client.fetchJSON('POST', '/intents/channels', {
        data: { type: 'io.cozy.intents', attributes: { action, type } }
      })) as { data: { id: string; attributes: ChannelAttributes } }
      attributes = response.data.attributes
    } catch (error: unknown) {
      throw readStackError(error) ?? error
    }
    if (isDisposed) throw new IntentError('channel_closed', 'Disposed')
    // Another request opened a channel to the same app meanwhile: one frame per app
    const existing = channels.find(
      channel => channel.slug === attributes.service.slug
    )
    return existing ?? mount(attributes)
  }

  const getChannel = async (action: string, type: string): Promise<Channel> => {
    const open = findChannel(action, type)
    if (open) return open
    const key = `${action.toLowerCase()} ${type}`
    let promise = opening.get(key)
    if (!promise) {
      promise = openChannel(action, type).finally(() => opening.delete(key))
      opening.set(key, promise)
    }
    return promise
  }

  window.addEventListener('message', onMessage)

  return {
    async request<T>(
      action: string,
      type: string,
      data?: unknown,
      requestOptions: IntentRequestOptions = {}
    ): Promise<T> {
      if (isDisposed) throw new IntentError('channel_closed', 'Disposed')
      const { signal } = requestOptions
      if (signal?.aborted) throw new IntentError('cancelled', 'Aborted')
      const channel = await getChannel(action, type)
      if (signal?.aborted) throw new IntentError('cancelled', 'Aborted')
      // The channel died while it was opening (never ready)
      if (!channels.includes(channel)) {
        throw new IntentError('channel_closed', 'The intents host went away')
      }
      return new Promise<T>((resolve, reject) => {
        const pending: Pending = {
          id: nextId++,
          action,
          type,
          data,
          options: requestOptions,
          resolve: resolve as (result: unknown) => void,
          reject,
          isSent: false,
          isShown: false,
          timer: null,
          onAbort: null
        }
        if (signal) {
          pending.onAbort = (): void => {
            if (pending.isSent) {
              post(channel, {
                jsonrpc: '2.0',
                method: 'cancel',
                params: { id: pending.id }
              })
            }
            settle(channel, pending)
            reject(new IntentError('cancelled', 'Aborted'))
          }
          signal.addEventListener('abort', pending.onAbort, { once: true })
        }
        channel.pending.set(pending.id, pending)
        if (channel.isReady) send(channel, pending)
      })
    },
    dispose(): void {
      isDisposed = true
      window.removeEventListener('message', onMessage)
      for (const channel of [...channels]) closeChannel(channel, 'Disposed')
    }
  }
}
