// What the bar and the call page of Twake Phone say to each other, version 1

export const PHONE_VERSION = 1
export const PHONE_HELLO = 'twake-phone:hello'
export const PHONE_CALL_PATH = '/embed/call'
export const PHONE_WINDOW_WIDTH = 360
/** The bar is 3rem high; the call window stays under it */
export const PHONE_TOP = 48

/** Where the call window is, from the bottom right corner of the page */
export interface PhonePlace {
  right: number
  bottom: number
}
export const PHONE_START: PhonePlace = { right: 24, bottom: 24 }

interface Size {
  width: number
  height: number
}

export interface PhoneCall {
  direction: 'inbound' | 'outbound'
  state: string
}

export type PhoneMessage =
  | { type: 'ready' }
  | { type: 'state'; calls: PhoneCall[] }
  | { type: 'window'; height: number }
  | { type: 'move'; dx: number; dy: number }

/** The call page of the Twake Phone at `url`, or null when it is no web address */
export const phonePage = (
  url: string
): { origin: string; href: string } | null => {
  try {
    const { protocol, origin } = new URL(url)
    if (protocol !== 'https:' && protocol !== 'http:') return null
    return { origin, href: `${origin}${PHONE_CALL_PATH}` }
  } catch {
    return null
  }
}

const isCall = (value: unknown): value is PhoneCall => {
  const call = value as Partial<PhoneCall> | null
  return (
    typeof call === 'object' &&
    call !== null &&
    (call.direction === 'inbound' || call.direction === 'outbound') &&
    typeof call.state === 'string'
  )
}

/** What a message of the call page says, or null: another origin, version or shape */
export const phoneMessage = (
  event: Pick<MessageEvent, 'origin' | 'data'>,
  origin: string
): PhoneMessage | null => {
  if (event.origin !== origin) return null
  const data = event.data as Record<string, unknown> | null
  if (typeof data !== 'object' || data === null || data.v !== PHONE_VERSION)
    return null
  switch (data.type) {
    case 'twake-phone:ready':
      return { type: 'ready' }
    case 'twake-phone:state':
      return Array.isArray(data.calls) && data.calls.every(isCall)
        ? { type: 'state', calls: data.calls }
        : null
    case 'twake-phone:window':
      return typeof data.height === 'number' &&
        Number.isFinite(data.height) &&
        data.height >= 0
        ? { type: 'window', height: data.height }
        : null
    case 'twake-phone:move':
      return Number.isFinite(data.dx) && Number.isFinite(data.dy)
        ? { type: 'move', dx: data.dx as number, dy: data.dy as number }
        : null
    default:
      return null
  }
}

/**
 * A call the person would lose by leaving the app. One that still rings here
 * goes on ringing on their other devices.
 */
export const inCall = (calls: readonly PhoneCall[]): boolean =>
  calls.some(
    call => !(call.direction === 'inbound' && call.state === 'ringing')
  )

const within = (value: number, max: number): number =>
  Math.min(Math.max(value, 0), Math.max(max, 0))

/** The place after a move to the right and down, the whole window kept on screen */
export const movedBy = (
  place: PhonePlace,
  { dx, dy }: { dx: number; dy: number },
  size: Size,
  viewport: Size
): PhonePlace => ({
  right: within(place.right - dx, viewport.width - size.width),
  bottom: within(place.bottom - dy, viewport.height - size.height)
})
