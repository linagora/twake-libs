import { describe, expect, it } from 'vitest'

import { inCall, movedBy, phoneMessage, phonePage } from './phone.js'

const PHONE = 'https://phone.example.org'

describe('phonePage', () => {
  it('is the call page at the origin of Twake Phone', () => {
    expect(phonePage('https://phone.example.org/some/page?x=1')).toEqual({
      origin: PHONE,
      href: 'https://phone.example.org/embed/call'
    })
  })

  it('is nothing for what is no web address', () => {
    for (const url of [
      '',
      'phone.example.org',
      'javascript:alert(1)',
      'data:text/html,x'
    ])
      expect(phonePage(url), url).toBeNull()
  })
})

describe('phoneMessage', () => {
  const from = (
    data: unknown,
    origin = PHONE
  ): ReturnType<typeof phoneMessage> => phoneMessage({ data, origin }, PHONE)

  it('reads what the call page says', () => {
    expect(from({ type: 'twake-phone:ready', v: 1 })).toEqual({ type: 'ready' })
    expect(from({ type: 'twake-phone:window', v: 1, height: 328 })).toEqual({
      type: 'window',
      height: 328
    })
    expect(from({ type: 'twake-phone:move', v: 1, dx: 5, dy: -3 })).toEqual({
      type: 'move',
      dx: 5,
      dy: -3
    })
    const calls = [{ id: 'c1', direction: 'inbound', state: 'ringing' }]
    expect(
      from({ type: 'twake-phone:state', v: 1, phone: 'registered', calls })
    ).toEqual({
      type: 'state',
      calls
    })
  })

  it('reads nothing from another origin, version or shape', () => {
    expect(
      from({ type: 'twake-phone:ready', v: 1 }, 'https://evil.example')
    ).toBeNull()
    for (const data of [
      null,
      'twake-phone:ready',
      { type: 'twake-phone:ready', v: 2 },
      { type: 'twake-phone:window', v: 1, height: '328' },
      { type: 'twake-phone:window', v: 1, height: -1 },
      { type: 'twake-phone:window', v: 1, height: Infinity },
      { type: 'twake-phone:move', v: 1, dx: 1 },
      { type: 'twake-phone:state', v: 1, calls: 'none' },
      { type: 'twake-phone:state', v: 1, calls: [{ state: 'ringing' }] },
      { type: 'twake-phone:other', v: 1 }
    ])
      expect(from(data), JSON.stringify(data)).toBeNull()
  })
})

describe('inCall', () => {
  it('is a call the person would lose, not one that only rings here', () => {
    expect(inCall([])).toBe(false)
    expect(inCall([{ direction: 'inbound', state: 'ringing' }])).toBe(false)
    expect(inCall([{ direction: 'outbound', state: 'ringing' }])).toBe(true)
    expect(inCall([{ direction: 'inbound', state: 'connected' }])).toBe(true)
    expect(inCall([{ direction: 'inbound', state: 'held' }])).toBe(true)
  })
})

describe('movedBy', () => {
  const size = { width: 360, height: 300 }
  const viewport = { width: 1280, height: 672 }

  it('follows the drag, and keeps the whole window on screen', () => {
    expect(
      movedBy({ right: 24, bottom: 24 }, { dx: -200, dy: -100 }, size, viewport)
    ).toEqual({
      right: 224,
      bottom: 124
    })
    expect(
      movedBy({ right: 24, bottom: 24 }, { dx: 500, dy: 500 }, size, viewport)
    ).toEqual({
      right: 0,
      bottom: 0
    })
    expect(
      movedBy(
        { right: 24, bottom: 24 },
        { dx: -5000, dy: -5000 },
        size,
        viewport
      )
    ).toEqual({
      right: 920,
      bottom: 372
    })
  })
})
