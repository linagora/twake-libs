import { logMessage } from './debug.js'
import {
  INTENT_METHOD,
  IntentError,
  PROTOCOL_VERSION,
  isMessage,
  matchesIntent,
  toResponseError,
  type IntentRequestMessage,
  type Message
} from './protocol.js'

/** The channel the stack inlines in the page of the intents host */
export interface IntentChannel {
  id: string
  /** URL of the client app */
  client: string
  clientSlug: string
  service: { slug: string; href: string }
  intents: { action: string; type: string }[]
}

/** The caller of a request, as the stack knows it: never read from a message */
export interface IntentCaller {
  slug: string
  origin: string
}

export interface IntentRequestContext<D = unknown> {
  id: number
  action: string
  type: string
  data: D
  caller: IntentCaller
  /** Aborted when the user dismissed the request, or once it is answered */
  signal: AbortSignal
  /**
   * Has the client show the frame. Throws a `busy` IntentError while another
   * request of the host is on screen: the request then fails with it.
   */
  show(): void
  resize(size: { width?: number; height?: number }): void
  /** Reports progress, which resets the timeout of a headless request */
  progress(data: unknown): void
}

export interface IntentHandler {
  action: string
  type: string
  /**
   * Resolves with the result. Throw `new IntentError('cancelled', ...)` when
   * the user closes the request from the handler's own close button.
   */
  handle(request: IntentRequestContext): unknown
}

export interface ServeIntentsOptions {
  handlers: IntentHandler[]
  /** The inlined channel, read from the `#cozy-intent-channel` script otherwise */
  channel?: IntentChannel
}

export interface IntentHost {
  readonly channel: IntentChannel
  stop(): void
}

const CHANNEL_SCRIPT_ID = 'cozy-intent-channel'

/** The channel the stack inlined in the page, null when there is none */
export function readIntentChannel(): IntentChannel | null {
  const script = document.getElementById(CHANNEL_SCRIPT_ID)
  if (!script?.textContent) return null
  const { id, attributes } = JSON.parse(script.textContent) as {
    id: string
    attributes: Omit<IntentChannel, 'id'>
  }
  return { id, ...attributes }
}

/**
 * The service half of intents V2, for the intents host page of an app:
 * answers the requests of the channel's client with the handlers, one
 * request on screen at a time.
 */
export function serveIntents(options: ServeIntentsOptions): IntentHost {
  const channel = options.channel ?? readIntentChannel()
  if (!channel) throw new Error('[twake-sdk] No intent channel in the page')
  const caller: IntentCaller = {
    slug: channel.clientSlug,
    origin: new URL(channel.client).origin
  }
  const parent = window.parent
  // Requests not answered yet, by id
  const running = new Map<number, AbortController>()
  let shownId: number | null = null

  const post = (message: Message): void => {
    logMessage('host', 'sent', caller.origin, message)
    parent.postMessage(message, caller.origin)
  }

  const answer = (
    id: number,
    outcome: { result?: unknown; error?: unknown }
  ): void => {
    const controller = running.get(id)
    if (!controller) return
    running.delete(id)
    if (shownId === id) shownId = null
    controller.abort()
    if ('error' in outcome) {
      post({ jsonrpc: '2.0', id, error: toResponseError(outcome.error) })
    } else {
      post({ jsonrpc: '2.0', id, result: outcome.result })
    }
  }

  const run = async (message: IntentRequestMessage): Promise<void> => {
    const { id, params } = message
    if (running.has(id)) return
    const controller = new AbortController()
    running.set(id, controller)
    const handler = options.handlers.find(candidate =>
      matchesIntent(candidate, params.action, params.type)
    )
    if (!handler) {
      answer(id, {
        error: new IntentError(
          'method_not_found',
          `No handler for ${params.action} ${params.type}`
        )
      })
      return
    }
    const request: IntentRequestContext = {
      id,
      action: params.action,
      type: params.type,
      data: params.data,
      caller,
      signal: controller.signal,
      show() {
        if (controller.signal.aborted) return
        if (shownId !== null && shownId !== id) {
          const busy = new IntentError('busy', 'Another intent is on screen')
          answer(id, { error: busy })
          throw busy
        }
        shownId = id
        post({ jsonrpc: '2.0', method: 'show', params: { id } })
      },
      resize(size) {
        if (controller.signal.aborted) return
        post({ jsonrpc: '2.0', method: 'resize', params: { id, ...size } })
      },
      progress(data) {
        if (controller.signal.aborted) return
        post({ jsonrpc: '2.0', method: 'progress', params: { id, data } })
      }
    }
    try {
      const result = await handler.handle(request)
      answer(id, { result })
    } catch (error: unknown) {
      answer(id, { error })
    }
  }

  const onMessage = (event: MessageEvent): void => {
    if (!isMessage(event.data)) return
    if (event.source !== parent || event.origin !== caller.origin) {
      logMessage('host', 'ignored', event.origin, event.data)
      return
    }
    const message = event.data
    logMessage('host', 'received', event.origin, message)
    if ('method' in message && message.method === INTENT_METHOD) {
      if ('id' in message) void run(message)
      return
    }
    if ('method' in message && message.method === 'cancel') {
      answer(message.params.id, {
        error: new IntentError('cancelled', 'Cancelled by the user')
      })
    }
  }

  const onPageHide = (): void => {
    post({ jsonrpc: '2.0', method: 'closed' })
  }

  // With the focus in the frame, the keys never reach the client page: the
  // host dismisses the request on screen, unless one of its own dialogs
  // already took the Escape
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (shownId === null) return
    answer(shownId, {
      error: new IntentError('cancelled', 'Cancelled by the user')
    })
  }

  window.addEventListener('message', onMessage)
  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('keydown', onKeyDown)
  post({
    jsonrpc: '2.0',
    method: 'ready',
    params: { version: PROTOCOL_VERSION }
  })

  return {
    channel,
    stop(): void {
      window.removeEventListener('message', onMessage)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('keydown', onKeyDown)
      for (const controller of running.values()) controller.abort()
      running.clear()
    }
  }
}
