import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Sdk, SdkStatus } from '@linagora/twake-sdk'

import { TwakeBarElement } from './TwakeBarElement.js'

customElements.define('twake-bar', TwakeBarElement)

const makeBar = (): TwakeBarElement => {
  const bar = document.createElement('twake-bar') as TwakeBarElement
  bar.setAttribute('app-slug', 'mail')
  bar.setAttribute('app-name', 'Mail')
  bar.setAttribute('theme', 'dark')
  document.body.append(bar)
  return bar
}

const header = (bar: TwakeBarElement): HTMLElement | null =>
  bar.shadowRoot?.querySelector<HTMLElement>('[data-testid="twake-bar"]') ??
  null

describe('<twake-bar>', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('renders the bar in its shadow tree and leaves the page alone', async () => {
    const bar = makeBar()

    await vi.waitFor(() => expect(header(bar)?.dataset.status).toBe('public'))
    expect(document.querySelector('[data-testid="twake-bar"]')).toBe(null)
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
    expect(localStorage.length).toBe(0)
    expect(document.body.children.length).toBe(1)
  })

  it('follows the client given as `sdk`', async () => {
    const bar = makeBar()
    const waiting: SdkStatus = 'waiting'
    const stopListening = (): void => undefined
    const sdk = {
      status: waiting,
      onStatusChange: (): (() => void) => stopListening
    } as unknown as Sdk
    bar.sdk = sdk

    await vi.waitFor(() => expect(header(bar)?.dataset.status).toBe('waiting'))
    // The client cannot be read back from the page
    expect((bar as unknown as Record<string, unknown>).sdk).toBe(undefined)
    expect(Object.values(bar)).not.toContain(sdk)
  })

  it('renders again when it comes back in the page', async () => {
    const bar = makeBar()
    await vi.waitFor(() => expect(header(bar)).not.toBe(null))

    bar.remove()
    expect(header(bar)).toBe(null)
    document.body.append(bar)

    await vi.waitFor(() => expect(header(bar)).not.toBe(null))
  })
})
