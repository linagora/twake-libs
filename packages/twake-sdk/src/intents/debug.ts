/** The `localStorage` key that turns the logs of the intents on: `'true'` */
export const DEBUG_KEY = 'twake-sdk:debug'

export type DebugSide = 'client' | 'host'
export type DebugDirection = 'sent' | 'received' | 'ignored'

const ARROWS: Record<DebugDirection, string> = {
  sent: '→',
  received: '←',
  ignored: '✗'
}

// Read at each message, so that the logs start without a reload
function isDebugEnabled(): boolean {
  try {
    return window.localStorage.getItem(DEBUG_KEY) === 'true'
  } catch {
    // Storage refused (privacy settings, sandboxed frame): no logs
    return false
  }
}

function summarize(message: unknown): string {
  if (typeof message !== 'object' || message === null) return String(message)
  const { method, id, error } = message as {
    method?: unknown
    id?: unknown
    error?: { message?: unknown }
  }
  const parts: string[] = []
  if (typeof method === 'string') parts.push(method)
  else if (error !== undefined) parts.push(`error: ${String(error.message)}`)
  else if (id !== undefined) parts.push('result')
  if (typeof id === 'number' || typeof id === 'string') parts.push(`#${id}`)
  return parts.join(' ')
}

/**
 * Logs a message of the intents protocol with `console.debug`, when
 * `localStorage['twake-sdk:debug']` is `'true'`. `peer` is the origin the
 * message goes to or comes from; an ignored message failed the origin or
 * window checks.
 */
export function logMessage(
  side: DebugSide,
  direction: DebugDirection,
  peer: string,
  message: unknown
): void {
  if (!isDebugEnabled()) return
  // eslint-disable-next-line no-console -- the debug mode logs on purpose
  console.debug(
    `[twake-sdk intents ${side}] ${ARROWS[direction]} ${peer} ${summarize(message)}`,
    message
  )
}
