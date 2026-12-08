/**
 * Intents V2: the messages between a client page and the intents host of a
 * service app. JSON-RPC 2.0 objects sent with `window.postMessage`, so the
 * values are structured clones (a `File` goes through), not JSON text.
 */

/** Version of the protocol, sent with `ready` */
export const PROTOCOL_VERSION = 1

/** Time the host has to send `ready` once the channel is open */
export const READY_TIMEOUT = 20_000

/** Time a headless request may stay silent (no answer, no progress) */
export const REQUEST_TIMEOUT = 30_000

/**
 * Error codes of a response, in the JSON-RPC range left to the
 * implementation (-32000 to -32099), and the ones of JSON-RPC
 */
export const ERROR_CODES = {
  /** The handler failed */
  failed: -32000,
  /** The user dismissed the request */
  cancelled: -32001,
  /** Another request of the host is on screen */
  busy: -32002,
  /** The host serves no handler for this action and type */
  methodNotFound: -32601
} as const

/** The one method of the protocol */
export const INTENT_METHOD = 'intent'

export interface IntentParams {
  action: string
  type: string
  data?: unknown
}

export interface IntentRequestMessage {
  jsonrpc: '2.0'
  id: number
  method: typeof INTENT_METHOD
  params: IntentParams
}

export interface ResponseError {
  code: number
  message: string
  data?: unknown
}

export type IntentResponseMessage =
  | { jsonrpc: '2.0'; id: number; result: unknown }
  | { jsonrpc: '2.0'; id: number; error: ResponseError }

/**
 * Notifications, without an `id` of their own. The ones about a request
 * carry its id in their params.
 *
 * - `ready` (host): the host is loaded.
 * - `show` (host): the request needs the frame on screen.
 * - `resize` (host): the size the request wants, in pixels.
 * - `progress` (host): the request goes on (an upload): resets its timeout.
 * - `closed` (host): the host page goes away (`pagehide`).
 * - `cancel` (client): the user dismissed the frame of the request.
 */
export type Notification =
  | { jsonrpc: '2.0'; method: 'ready'; params: { version: number } }
  | { jsonrpc: '2.0'; method: 'show'; params: { id: number } }
  | {
      jsonrpc: '2.0'
      method: 'resize'
      params: { id: number; width?: number; height?: number }
    }
  | {
      jsonrpc: '2.0'
      method: 'progress'
      params: { id: number; data: unknown }
    }
  | { jsonrpc: '2.0'; method: 'closed'; params?: undefined }
  | { jsonrpc: '2.0'; method: 'cancel'; params: { id: number } }

export type Message =
  IntentRequestMessage | IntentResponseMessage | Notification

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** A JSON-RPC 2.0 object, the only messages both sides read */
export function isMessage(value: unknown): value is Message {
  return isRecord(value) && value.jsonrpc === '2.0'
}

export function isResponse(message: Message): message is IntentResponseMessage {
  return 'id' in message && !('method' in message)
}

/**
 * The stack's matching of a manifest intent: the action whatever its case,
 * the type exactly, or a `type/*` wildcard on its first part
 */
export function matchesIntent(
  declared: { action: string; type: string },
  action: string,
  type: string
): boolean {
  if (declared.action.toLowerCase() !== action.toLowerCase()) return false
  if (declared.type === type) return true
  if (!declared.type.endsWith('/*')) return false
  return declared.type.split('/')[0] === type.split('/')[0]
}

/** Codes of `IntentError` */
export type IntentErrorCode =
  /** No installed app serves the intent: `availableApps` lists the registry ones */
  | 'no_service'
  /** Apps serve the intent, none with an intents host: fall back to V1 */
  | 'no_intents_host'
  | 'cancelled'
  | 'busy'
  | 'timeout'
  /** The host went away, or never got ready */
  | 'channel_closed'
  | 'method_not_found'
  | 'failed'

export class IntentError extends Error {
  readonly code: IntentErrorCode
  /** `no_service`: the registry apps that would serve the intent */
  readonly availableApps: { slug: string; name: string }[]

  constructor(
    code: IntentErrorCode,
    message: string,
    availableApps: { slug: string; name: string }[] = []
  ) {
    super(message)
    this.name = 'IntentError'
    this.code = code
    this.availableApps = availableApps
  }
}

const CODE_BY_NUMBER: Record<number, IntentErrorCode> = {
  [ERROR_CODES.cancelled]: 'cancelled',
  [ERROR_CODES.busy]: 'busy',
  [ERROR_CODES.methodNotFound]: 'method_not_found'
}

export function toIntentError(error: ResponseError): IntentError {
  return new IntentError(CODE_BY_NUMBER[error.code] ?? 'failed', error.message)
}

export function toResponseError(error: unknown): ResponseError {
  if (error instanceof IntentError) {
    const number =
      error.code === 'cancelled'
        ? ERROR_CODES.cancelled
        : error.code === 'busy'
          ? ERROR_CODES.busy
          : error.code === 'method_not_found'
            ? ERROR_CODES.methodNotFound
            : ERROR_CODES.failed
    return { code: number, message: error.message }
  }
  // A plain message: an error object may hold what postMessage cannot clone
  const message = error instanceof Error ? error.message : String(error)
  return { code: ERROR_CODES.failed, message }
}
