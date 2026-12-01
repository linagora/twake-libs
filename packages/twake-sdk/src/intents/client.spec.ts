// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createIntentClient,
  type IntentClient,
  type IntentStackClient
} from './client.js'
import { ERROR_CODES, IntentError } from './protocol.js'

const HOST_ORIGIN = 'https://alice-drive.twake.example'
const HOST_HREF = `${HOST_ORIGIN}/intents/host?channel=c1`

const CHANNEL = {
  data: {
    id: 'c1',
    type: 'io.cozy.intents',
    attributes: {
      client: 'https://mail.twake.example',
      clientSlug: 'mail',
      service: { slug: 'drive', href: HOST_HREF },
      intents: [
        { action: 'PICK', type: 'io.cozy.files' },
        { action: 'LOOKUP', type: 'io.cozy.files' },
        { action: 'UPLOAD', type: 'image/*' }
      ]
    }
  }
}

// jsdom has no modal dialog
HTMLDialogElement.prototype.showModal = function showModal(
  this: HTMLDialogElement
): void {
  this.open = true
}
HTMLDialogElement.prototype.close = function close(
  this: HTMLDialogElement
): void {
  this.open = false
  this.dispatchEvent(new Event('close'))
}

const frame = (): HTMLIFrameElement => {
  const iframe = document.querySelector('dialog iframe')
  if (!(iframe instanceof HTMLIFrameElement)) throw new Error('No frame')
  return iframe
}

const fromHost = (data: unknown, origin = HOST_ORIGIN): void => {
  window.dispatchEvent(
    new MessageEvent('message', {
      data,
      origin,
      source: frame().contentWindow
    })
  )
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await Promise.resolve()
}

describe('createIntentClient', () => {
  let fetchJSON: ReturnType<typeof vi.fn<IntentStackClient['fetchJSON']>>
  let intents: IntentClient
  let sent: unknown[]

  beforeEach(() => {
    fetchJSON = vi
      .fn<IntentStackClient['fetchJSON']>()
      .mockResolvedValue(CHANNEL)
    intents = createIntentClient({ client: { fetchJSON }, title: 'Drive' })
    sent = []
  })

  afterEach(() => {
    intents.dispose()
    vi.useRealTimers()
  })

  const spyFrame = (): void => {
    const target = frame().contentWindow
    if (!target) throw new Error('No window')
    vi.spyOn(target, 'postMessage').mockImplementation((message: unknown) => {
      sent.push(message)
    })
  }

  const ready = (): void => {
    fromHost({ jsonrpc: '2.0', method: 'ready', params: { version: 1 } })
  }

  it('opens one channel, queues until ready, then answers by id', async () => {
    const lookup = intents.request('LOOKUP', 'io.cozy.files', {
      references: []
    })
    await flush()
    expect(fetchJSON).toHaveBeenCalledWith('POST', '/intents/channels', {
      data: {
        type: 'io.cozy.intents',
        attributes: { action: 'LOOKUP', type: 'io.cozy.files' }
      }
    })
    const dialog = document.querySelector('dialog')
    expect(dialog?.open).toBe(false)
    expect(frame().getAttribute('src')).toBe(HOST_HREF)
    expect(frame().getAttribute('title')).toBe('Drive')
    spyFrame()
    expect(sent).toEqual([])

    ready()
    expect(sent).toEqual([
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'intent',
        params: {
          action: 'LOOKUP',
          type: 'io.cozy.files',
          data: { references: [] }
        }
      }
    ])
    fromHost({ jsonrpc: '2.0', id: 1, result: { files: {} } })
    await expect(lookup).resolves.toEqual({ files: {} })

    // A later intent the channel serves goes straight to the frame
    const upload = intents.request('upload', 'image/png', { name: 'a.png' })
    await flush()
    expect(fetchJSON).toHaveBeenCalledTimes(1)
    expect(document.querySelectorAll('dialog')).toHaveLength(1)
    expect(sent[1]).toMatchObject({ id: 2, params: { action: 'upload' } })
    fromHost({
      jsonrpc: '2.0',
      id: 2,
      error: { code: ERROR_CODES.failed, message: 'Quota' }
    })
    await expect(upload).rejects.toMatchObject({
      code: 'failed',
      message: 'Quota'
    })
  })

  it('ignores messages from another origin', async () => {
    const lookup = intents.request('LOOKUP', 'io.cozy.files')
    await flush()
    spyFrame()
    fromHost(
      { jsonrpc: '2.0', method: 'ready', params: { version: 1 } },
      'https://evil.example'
    )
    expect(sent).toEqual([])
    ready()
    fromHost({ jsonrpc: '2.0', id: 1, result: 'evil' }, 'https://evil.example')
    fromHost({ jsonrpc: '2.0', id: 1, result: 'ok' })
    await expect(lookup).resolves.toBe('ok')
  })

  it('shows the dialog on show, hides it with the answer', async () => {
    const onShow = vi.fn()
    const pick = intents.request('PICK', 'io.cozy.files', {}, { onShow })
    await flush()
    spyFrame()
    ready()
    const dialog = document.querySelector('dialog')
    // show is honoured only for a pending request
    fromHost({ jsonrpc: '2.0', method: 'show', params: { id: 42 } })
    expect(dialog?.open).toBe(false)
    fromHost({ jsonrpc: '2.0', method: 'show', params: { id: 1 } })
    expect(dialog?.open).toBe(true)
    expect(onShow).toHaveBeenCalled()
    fromHost({ jsonrpc: '2.0', id: 1, result: [{ id: 'f1' }] })
    await expect(pick).resolves.toEqual([{ id: 'f1' }])
    expect(dialog?.open).toBe(false)
  })

  it('sends cancel when the user dismisses the dialog', async () => {
    const pick = intents.request('PICK', 'io.cozy.files')
    await flush()
    spyFrame()
    ready()
    fromHost({ jsonrpc: '2.0', method: 'show', params: { id: 1 } })
    document
      .querySelector('dialog')
      ?.dispatchEvent(new Event('cancel', { cancelable: true }))
    expect(sent[1]).toEqual({
      jsonrpc: '2.0',
      method: 'cancel',
      params: { id: 1 }
    })
    fromHost({
      jsonrpc: '2.0',
      id: 1,
      error: { code: ERROR_CODES.cancelled, message: 'Cancelled' }
    })
    await expect(pick).rejects.toMatchObject({ code: 'cancelled' })
  })

  it('times out a silent headless request, progress resets the timer', async () => {
    vi.useFakeTimers()
    const onProgress = vi.fn()
    const upload = intents.request(
      'UPLOAD',
      'image/png',
      {},
      { onProgress, timeout: 1000 }
    )
    await flush()
    spyFrame()
    ready()
    vi.advanceTimersByTime(900)
    fromHost({
      jsonrpc: '2.0',
      method: 'progress',
      params: { id: 1, data: 50 }
    })
    expect(onProgress).toHaveBeenCalledWith(50)
    vi.advanceTimersByTime(900)
    fromHost({ jsonrpc: '2.0', id: 1, result: 'done' })
    await expect(upload).resolves.toBe('done')

    const late = intents.request('UPLOAD', 'image/png', {}, { timeout: 1000 })
    const rejected = expect(late).rejects.toMatchObject({ code: 'timeout' })
    await flush()
    vi.advanceTimersByTime(1000)
    await rejected
  })

  it('rejects the pending requests and removes the frame when the host goes away', async () => {
    const lookup = intents.request('LOOKUP', 'io.cozy.files')
    await flush()
    ready()
    fromHost({ jsonrpc: '2.0', method: 'closed' })
    await expect(lookup).rejects.toMatchObject({ code: 'channel_closed' })
    expect(document.querySelector('dialog')).toBe(null)
  })

  it('rejects when the host never gets ready', async () => {
    vi.useFakeTimers()
    const lookup = intents.request('LOOKUP', 'io.cozy.files')
    const rejected = expect(lookup).rejects.toMatchObject({
      code: 'channel_closed'
    })
    await flush()
    vi.advanceTimersByTime(20_000)
    await rejected
  })

  it('aborts a request with its signal', async () => {
    const controller = new AbortController()
    const pick = intents.request(
      'PICK',
      'io.cozy.files',
      {},
      { signal: controller.signal }
    )
    await flush()
    spyFrame()
    ready()
    controller.abort()
    await expect(pick).rejects.toMatchObject({ code: 'cancelled' })
    expect(sent[1]).toEqual({
      jsonrpc: '2.0',
      method: 'cancel',
      params: { id: 1 }
    })
  })

  it('tells a missing intents host from a missing service', async () => {
    fetchJSON.mockRejectedValueOnce(
      Object.assign(new Error('Not Found'), {
        reason: { errors: [{ code: 'no_intents_host', detail: 'V1 only' }] }
      })
    )
    await expect(
      intents.request('PICK', 'io.cozy.files')
    ).rejects.toMatchObject({
      code: 'no_intents_host'
    })
    fetchJSON.mockRejectedValueOnce(
      Object.assign(new Error('Not Found'), {
        reason: {
          errors: [
            {
              code: 'no_service',
              detail: 'None',
              meta: { availableApps: [{ slug: 'drive', name: 'Drive' }] }
            }
          ]
        }
      })
    )
    const error: unknown = await intents
      .request('PICK', 'io.cozy.files')
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(IntentError)
    expect((error as IntentError).availableApps).toEqual([
      { slug: 'drive', name: 'Drive' }
    ])
    expect(document.querySelector('dialog')).toBe(null)
  })

  it('opens one channel for concurrent requests', async () => {
    const first = intents.request('LOOKUP', 'io.cozy.files')
    const second = intents.request('PICK', 'io.cozy.files')
    await flush()
    expect(document.querySelectorAll('dialog')).toHaveLength(1)
    ready()
    fromHost({ jsonrpc: '2.0', id: 1, result: 1 })
    fromHost({ jsonrpc: '2.0', id: 2, result: 2 })
    await expect(Promise.all([first, second])).resolves.toEqual([1, 2])
  })
})
