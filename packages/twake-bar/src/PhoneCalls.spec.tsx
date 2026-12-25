import { act, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { TwakeBar } from './TwakeBar.js'
import { makeSdk, renderWithSdk } from './testUtils.js'

const APP = { slug: 'calendar', name: 'Calendar', icon: 'https://cal/icon.svg' }
const PHONE = 'https://phone.example.org'

const renderBar = (
  sdk = makeSdk(),
  phone: { url: string } | null = { url: PHONE }
): ReturnType<typeof renderWithSdk> =>
  renderWithSdk(
    <TwakeBar app={APP} onLogOut={vi.fn()} phone={phone ?? undefined} />,
    sdk
  )

const frame = (): HTMLIFrameElement | null =>
  screen.queryByTestId<HTMLIFrameElement>('twake-bar-phone')

const hear = (
  data: unknown,
  origin = PHONE,
  source: unknown = frame()?.contentWindow
): void =>
  act(() => {
    const event = new MessageEvent('message', { data, origin })
    Object.defineProperty(event, 'source', { value: source })
    window.dispatchEvent(event)
  })

const leaving = (): boolean => {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

describe('the calls of Twake Phone in the bar', () => {
  it('frames nothing without the phone prop, on a public page, or for what is no address', () => {
    renderBar(makeSdk(), null)
    expect(frame()).toBeNull()
    renderBar(makeSdk({ status: 'public' }))
    expect(frame()).toBeNull()
    renderBar(makeSdk(), { url: 'javascript:alert(1)' })
    expect(frame()).toBeNull()
  })

  it('frames the call page with the microphone, laid out but not shown until its window has a height', () => {
    renderBar()
    const el = frame()!
    expect(el.src).toBe('https://phone.example.org/embed/call')
    expect(el.getAttribute('allow')).toBe('microphone; autoplay')
    expect(el.title).toBe('Calls')
    expect(el.style.visibility).toBe('hidden')
    expect(el.style.display).toBe('')

    hear({ type: 'twake-phone:window', v: 1, height: 328 })
    expect([el.style.visibility, el.style.height]).toEqual(['visible', '328px'])
    hear({ type: 'twake-phone:window', v: 1, height: 0 })
    expect(el.style.visibility).toBe('hidden')
  })

  it('greets the call page at its origin, when it loads and when it says it is ready', () => {
    renderBar()
    const post = vi.spyOn(frame()!.contentWindow!, 'postMessage')
    act(() => void frame()!.dispatchEvent(new Event('load')))
    hear({ type: 'twake-phone:ready', v: 1 })
    expect(post.mock.calls).toEqual([
      [{ type: 'twake-phone:hello', v: 1 }, PHONE],
      [{ type: 'twake-phone:hello', v: 1 }, PHONE]
    ])
  })

  it('moves the window as the person drags it', () => {
    renderBar()
    hear({ type: 'twake-phone:move', v: 1, dx: -100, dy: -50 })
    expect([frame()!.style.right, frame()!.style.bottom]).toEqual([
      '124px',
      '74px'
    ])
  })

  it('keeps the window under the bar when it grows, and returns to its place after', () => {
    renderBar()
    const grow = (height: number): void =>
      hear({ type: 'twake-phone:window', v: 1, height })
    hear({ type: 'twake-phone:move', v: 1, dx: 0, dy: -300 })
    grow(300)
    expect(frame()!.style.bottom).toBe('324px')
    grow(500)
    expect(frame()!.style.bottom).toBe(`${window.innerHeight - 48 - 500}px`)
    grow(300)
    expect(frame()!.style.bottom).toBe('324px')
  })

  it('listens to the frame only, at the origin of Twake Phone', () => {
    renderBar()
    hear(
      { type: 'twake-phone:window', v: 1, height: 328 },
      'https://evil.example'
    )
    hear({ type: 'twake-phone:window', v: 1, height: 328 }, PHONE, window)
    expect(frame()!.style.visibility).toBe('hidden')
  })

  it('asks before the app is left during a call, not for a call that only rings', () => {
    renderBar()
    const state = (calls: unknown[]): void =>
      hear({ type: 'twake-phone:state', v: 1, phone: 'registered', calls })
    expect(leaving()).toBe(false)
    state([{ id: 'c1', direction: 'inbound', state: 'ringing' }])
    expect(leaving()).toBe(false)
    state([{ id: 'c1', direction: 'inbound', state: 'connected' }])
    expect(leaving()).toBe(true)
    state([])
    expect(leaving()).toBe(false)
  })
})
