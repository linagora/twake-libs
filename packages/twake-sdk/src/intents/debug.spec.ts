// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DEBUG_KEY } from './debug.js'
import { serveIntents, type IntentHost } from './service.js'

const CLIENT_ORIGIN = 'https://mail.twake.example'

describe('debug logs', () => {
  let host: IntentHost | null = null
  let debug: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.spyOn(window, 'postMessage').mockImplementation(() => undefined)
    debug = vi.spyOn(console, 'debug').mockImplementation(() => undefined)
  })

  afterEach(() => {
    host?.stop()
    host = null
    window.localStorage.removeItem(DEBUG_KEY)
    vi.restoreAllMocks()
  })

  const start = (): void => {
    host = serveIntents({
      channel: {
        id: 'c1',
        client: CLIENT_ORIGIN,
        clientSlug: 'mail',
        service: { slug: 'drive', href: 'https://drive.twake.example/host' },
        intents: []
      },
      handlers: []
    })
  }

  it('logs nothing by default', () => {
    start()
    expect(debug).not.toHaveBeenCalled()
  })

  it('logs the messages sent, received and ignored once turned on', () => {
    window.localStorage.setItem(DEBUG_KEY, 'true')
    start()
    expect(debug).toHaveBeenCalledWith(
      `[twake-sdk intents host] → ${CLIENT_ORIGIN} ready`,
      { jsonrpc: '2.0', method: 'ready', params: { version: 1 } }
    )
    const cancel = { jsonrpc: '2.0', method: 'cancel', params: { id: 4 } }
    window.dispatchEvent(
      new MessageEvent('message', {
        data: cancel,
        origin: CLIENT_ORIGIN,
        source: window
      })
    )
    expect(debug).toHaveBeenCalledWith(
      `[twake-sdk intents host] ← ${CLIENT_ORIGIN} cancel`,
      cancel
    )
    window.dispatchEvent(
      new MessageEvent('message', {
        data: cancel,
        origin: 'https://evil.example',
        source: window
      })
    )
    expect(debug).toHaveBeenCalledWith(
      '[twake-sdk intents host] ✗ https://evil.example cancel',
      cancel
    )
  })
})
