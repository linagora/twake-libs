// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ERROR_CODES, IntentError } from './protocol.js'
import {
  readIntentChannel,
  serveIntents,
  type IntentChannel,
  type IntentHost,
  type IntentRequestContext
} from './service.js'

const CLIENT_ORIGIN = 'https://mail.twake.example'

const CHANNEL: IntentChannel = {
  id: 'c1',
  client: `${CLIENT_ORIGIN}/`,
  clientSlug: 'mail',
  service: { slug: 'drive', href: 'https://drive.twake.example/intents/host' },
  intents: []
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await Promise.resolve()
}

describe('serveIntents', () => {
  let sent: unknown[]
  let host: IntentHost | null

  beforeEach(() => {
    sent = []
    host = null
    // In jsdom the page is its own parent
    vi.spyOn(window, 'postMessage').mockImplementation(
      (message: unknown, targetOrigin?: unknown) => {
        sent.push({ message, targetOrigin })
      }
    )
  })

  afterEach(() => {
    host?.stop()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  const fromClient = (data: unknown, origin = CLIENT_ORIGIN): void => {
    window.dispatchEvent(
      new MessageEvent('message', { data, origin, source: window })
    )
  }

  const request = (id: number, action: string, data?: unknown): void => {
    fromClient({
      jsonrpc: '2.0',
      id,
      method: 'intent',
      params: { action, type: 'io.cozy.files', data }
    })
  }

  const messages = (): unknown[] =>
    sent.map(entry => (entry as { message: unknown }).message)

  it('sends ready to the client origin only', () => {
    host = serveIntents({ channel: CHANNEL, handlers: [] })
    expect(sent).toEqual([
      {
        message: { jsonrpc: '2.0', method: 'ready', params: { version: 1 } },
        targetOrigin: CLIENT_ORIGIN
      }
    ])
  })

  it('reads the channel the stack inlined', () => {
    document.body.innerHTML = `<script type="application/json" id="cozy-intent-channel">${JSON.stringify(
      {
        type: 'io.cozy.intents',
        id: 'c1',
        attributes: { ...CHANNEL, id: undefined }
      }
    )}</script>`
    expect(readIntentChannel()).toMatchObject({ id: 'c1', clientSlug: 'mail' })
  })

  it('answers each request by id, with the caller from the channel', async () => {
    const handle = vi.fn(({ data, caller }: IntentRequestContext) => ({
      data,
      caller
    }))
    host = serveIntents({
      channel: CHANNEL,
      handlers: [{ action: 'LOOKUP', type: 'io.cozy.files', handle }]
    })
    request(3, 'lookup', { references: [] })
    await flush()
    expect(messages()).toContainEqual({
      jsonrpc: '2.0',
      id: 3,
      result: {
        data: { references: [] },
        caller: { slug: 'mail', origin: CLIENT_ORIGIN }
      }
    })
  })

  it('ignores messages from another origin', async () => {
    const handle = vi.fn()
    host = serveIntents({
      channel: CHANNEL,
      handlers: [{ action: 'LOOKUP', type: 'io.cozy.files', handle }]
    })
    fromClient(
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'intent',
        params: { action: 'LOOKUP', type: 'io.cozy.files' }
      },
      'https://evil.example'
    )
    await flush()
    expect(handle).not.toHaveBeenCalled()
  })

  it('answers an unknown intent with method not found', async () => {
    host = serveIntents({ channel: CHANNEL, handlers: [] })
    request(1, 'OPEN')
    await flush()
    expect(messages()).toContainEqual({
      jsonrpc: '2.0',
      id: 1,
      error: {
        code: ERROR_CODES.methodNotFound,
        message: 'No handler for OPEN io.cozy.files'
      }
    })
  })

  it('sends show, and answers busy to a second request on screen', async () => {
    let finishFirst: (value: unknown) => void = () => undefined
    host = serveIntents({
      channel: CHANNEL,
      handlers: [
        {
          action: 'PICK',
          type: 'io.cozy.files',
          handle: (request): unknown => {
            request.show()
            return new Promise(resolve => {
              finishFirst = resolve
            })
          }
        }
      ]
    })
    request(1, 'PICK')
    await flush()
    expect(messages()).toContainEqual({
      jsonrpc: '2.0',
      method: 'show',
      params: { id: 1 }
    })
    request(2, 'PICK')
    await flush()
    expect(messages()).toContainEqual({
      jsonrpc: '2.0',
      id: 2,
      error: { code: ERROR_CODES.busy, message: 'Another intent is on screen' }
    })
    finishFirst(['f1'])
    await flush()
    expect(messages()).toContainEqual({ jsonrpc: '2.0', id: 1, result: ['f1'] })
  })

  it('answers cancelled when the client dismisses, and aborts the handler', async () => {
    const seen: { signal: AbortSignal | null } = { signal: null }
    host = serveIntents({
      channel: CHANNEL,
      handlers: [
        {
          action: 'PICK',
          type: 'io.cozy.files',
          handle: (request): unknown => {
            seen.signal = request.signal
            request.show()
            return new Promise(() => undefined)
          }
        }
      ]
    })
    request(1, 'PICK')
    await flush()
    fromClient({ jsonrpc: '2.0', method: 'cancel', params: { id: 1 } })
    expect(seen.signal?.aborted).toBe(true)
    expect(messages()).toContainEqual({
      jsonrpc: '2.0',
      id: 1,
      error: { code: ERROR_CODES.cancelled, message: 'Cancelled by the user' }
    })
  })

  it('sends the message of a failed handler, and its own cancel', async () => {
    host = serveIntents({
      channel: CHANNEL,
      handlers: [
        {
          action: 'UPLOAD',
          type: 'io.cozy.files',
          handle: (request): unknown => {
            request.progress({ loaded: 1, total: 2 })
            throw new Error('Quota exceeded')
          }
        },
        {
          action: 'PICK',
          type: 'io.cozy.files',
          handle: (): never => {
            throw new IntentError('cancelled', 'Closed')
          }
        }
      ]
    })
    request(1, 'UPLOAD')
    request(2, 'PICK')
    await flush()
    expect(messages()).toContainEqual({
      jsonrpc: '2.0',
      method: 'progress',
      params: { id: 1, data: { loaded: 1, total: 2 } }
    })
    expect(messages()).toContainEqual({
      jsonrpc: '2.0',
      id: 1,
      error: { code: ERROR_CODES.failed, message: 'Quota exceeded' }
    })
    expect(messages()).toContainEqual({
      jsonrpc: '2.0',
      id: 2,
      error: { code: ERROR_CODES.cancelled, message: 'Closed' }
    })
  })

  it('cancels the request on screen on Escape, unless the page took it', async () => {
    host = serveIntents({
      channel: CHANNEL,
      handlers: [
        {
          action: 'PICK',
          type: 'io.cozy.files',
          handle: (request): unknown => {
            request.show()
            return new Promise(() => undefined)
          }
        }
      ]
    })
    request(1, 'PICK')
    await flush()
    const taken = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true
    })
    taken.preventDefault()
    window.dispatchEvent(taken)
    expect(
      messages().some(
        message =>
          typeof message === 'object' && message !== null && 'error' in message
      )
    ).toBe(false)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(messages()).toContainEqual({
      jsonrpc: '2.0',
      id: 1,
      error: { code: ERROR_CODES.cancelled, message: 'Cancelled by the user' }
    })
  })

  it('tells the client when the page goes away', () => {
    host = serveIntents({ channel: CHANNEL, handlers: [] })
    window.dispatchEvent(new Event('pagehide'))
    expect(messages()).toContainEqual({ jsonrpc: '2.0', method: 'closed' })
  })
})
