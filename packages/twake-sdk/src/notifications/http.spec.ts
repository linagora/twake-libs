import { afterEach, describe, expect, it, vi, type Mock } from 'vitest'

import { json, stubFetch } from '../testUtils.js'
import type { AccessTokenProvider } from '../types.js'
import { createNotificationsClient, NotificationsError } from './http.js'
import type { NotificationsEvent } from './types.js'

const URL_ = 'https://notifications.twake.example/api'

// Gives the tokens in turn, the last one again and again.
const tokens = (...values: (string | null)[]): Mock<AccessTokenProvider> =>
  vi.fn<AccessTokenProvider>(() => {
    const value = values.length > 1 ? values.shift() : values[0]
    return Promise.resolve(
      value === null || value === undefined ? null : { accessToken: value }
    )
  })

const STREAM = { status: 200, headers: { 'Content-Type': 'text/event-stream' } }

// A stream that sends its chunks, then ends, or stays open when `open`.
const sse = (chunks: string[], open = false, init = STREAM): Response =>
  new Response(
    new ReadableStream({
      start(controller): void {
        for (const chunk of chunks)
          controller.enqueue(new TextEncoder().encode(chunk))
        if (!open) controller.close()
      }
    }),
    init
  )

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('createNotificationsClient', () => {
  it('lists with the filters and the token of the host app', async () => {
    const fetchMock = stubFetch({
      '/api/notifications': () => json({ items: [], next_cursor: 'c2' })
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('token-1')
    })
    const page = await client.list({
      app: 'project',
      read: false,
      archived: true,
      limit: 10
    })
    expect(page).toEqual({ items: [], next_cursor: 'c2' })
    const [input, init] = fetchMock.mock.calls[0] ?? []
    expect(input?.searchParams.toString()).toBe(
      'app=project&read=false&archived=true&limit=10'
    )
    expect(new Headers(init?.headers).get('Authorization')).toBe(
      'Bearer token-1'
    )
  })

  it('asks for a new token once when the service refuses one', async () => {
    let calls = 0
    stubFetch({
      '/api/notifications/unread-count': () =>
        ++calls === 1
          ? json({ error: 'unauthorized' }, 401)
          : json({ count: 3 })
    })
    const getAccessToken = tokens('old', 'new')
    const client = createNotificationsClient({ url: URL_, getAccessToken })
    expect(await client.unreadCount()).toBe(3)
    expect(getAccessToken.mock.calls.map(([reason]) => reason)).toEqual([
      'init',
      'expired'
    ])
  })

  it('fails without calling the service when the host has no token', async () => {
    const fetchMock = stubFetch({})
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens(null)
    })
    await expect(client.unreadCount()).rejects.toMatchObject({
      name: 'NotificationsError',
      status: 401
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts the states of a notification', async () => {
    const fetchMock = stubFetch({
      '/api/notifications/n%201/read': () =>
        new Response(null, { status: 204 }),
      '/api/notifications/n%201/unread': () =>
        new Response(null, { status: 204 }),
      '/api/notifications/n%201/archive': () =>
        new Response(null, { status: 204 })
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    await client.markRead('n 1')
    await client.markUnread('n 1')
    await client.archive('n 1')
    expect(
      fetchMock.mock.calls.map(([input, init]) => [
        input.pathname,
        init?.method
      ])
    ).toEqual([
      ['/api/notifications/n%201/read', 'POST'],
      ['/api/notifications/n%201/unread', 'POST'],
      ['/api/notifications/n%201/archive', 'POST']
    ])
  })

  it('gives the error code of the service', async () => {
    stubFetch({
      '/api/notifications/n1/actions/accept': () =>
        json({ error: 'action_taken' }, 409)
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    const error = await client
      .runAction('n1', 'accept')
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(NotificationsError)
    expect(error).toMatchObject({ status: 409, code: 'action_taken' })
  })

  it('reads and writes the preferences of an app', async () => {
    const preferences = { app: 'project', events: [] }
    const fetchMock = stubFetch({ '/api/preferences': () => json(preferences) })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    expect(await client.getPreferences('project')).toEqual(preferences)
    const update = {
      app: 'project',
      changes: [
        {
          event: 'project.task.assigned',
          channel: 'mail' as const,
          enabled: false
        }
      ]
    }
    await client.updatePreferences(update)
    const [input, init] = fetchMock.mock.calls[1] ?? []
    expect(fetchMock.mock.calls[0]?.[0].searchParams.get('app')).toBe('project')
    expect(init?.method).toBe('PUT')
    expect(input?.pathname).toBe('/api/preferences')
    expect(JSON.parse(init?.body as string)).toEqual(update)
  })

  it('streams the events of the service, and says when it reconnected', async () => {
    let opened = 0
    stubFetch({
      '/api/stream': () =>
        ++opened === 1
          ? sse([
              ': heartbeat\n\n',
              'event: unread_count\ndata: {"count":2}\n\n',
              'event: notification.created\ndata: {"id":"n1"}\n',
              '\nevent: notification.updated\ndata: {"id":"n2"}\n\n'
            ])
          : sse(['event: unread_count\ndata: {"count":1}\n\n'], true)
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t'),
      reconnectDelay: 1
    })
    const events: NotificationsEvent[] = []
    const close = client.subscribe(event => events.push(event))
    try {
      await vi.waitFor(() => expect(events).toHaveLength(5))
    } finally {
      close()
    }
    expect(events).toEqual([
      { type: 'unread_count', count: 2 },
      { type: 'notification.created', notification: { id: 'n1' } },
      { type: 'notification.updated', notification: { id: 'n2' } },
      { type: 'reconnected' },
      { type: 'unread_count', count: 1 }
    ])
  })

  it('keeps growing the delay when short sessions send their first event', async () => {
    vi.useFakeTimers()
    const times: number[] = []
    stubFetch({
      '/api/stream': () => {
        times.push(Date.now())
        return sse(['event: unread_count\ndata: {"count":1}\n\n'])
      }
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    const close = client.subscribe(() => undefined)
    await vi.advanceTimersByTimeAsync(1000 + 2000 + 4000)
    close()
    expect(times.map(time => time - (times[0] ?? 0))).toEqual([
      0, 1000, 3000, 7000
    ])
  })

  it.each([
    ['a JSON answer', (): Response => json({ items: [] })],
    [
      'an answer whose media type only names event-stream in a parameter',
      (): Response =>
        sse(['event: unread_count\ndata: {"count":9}\n\n'], false, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; profile="text/event-stream"'
          }
        })
    ]
  ])('does not count %s as opened', async (_, notAStream) => {
    let calls = 0
    stubFetch({
      '/api/stream': () => {
        calls += 1
        if (calls === 2) return notAStream()
        return sse(['event: unread_count\ndata: {"count":1}\n\n'], calls > 3)
      }
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t'),
      reconnectDelay: 1
    })
    const events: NotificationsEvent[] = []
    const close = client.subscribe(event => events.push(event))
    try {
      await vi.waitFor(() =>
        expect(
          events.filter(event => event.type === 'unread_count')
        ).toHaveLength(3)
      )
    } finally {
      close()
    }
    expect(events.filter(event => event.type === 'reconnected')).toHaveLength(2)
  })

  it('reads the media type whatever its case and parameters', async () => {
    stubFetch({
      '/api/stream': () =>
        sse(['event: unread_count\ndata: {"count":1}\n\n'], true, {
          status: 200,
          headers: { 'Content-Type': 'Text/Event-Stream; charset=utf-8' }
        })
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    const events: NotificationsEvent[] = []
    const close = client.subscribe(event => events.push(event))
    try {
      await vi.waitFor(() =>
        expect(events).toEqual([{ type: 'unread_count', count: 1 }])
      )
    } finally {
      close()
    }
  })

  it('keeps growing the delay when slow attempts fail without opening', async () => {
    vi.useFakeTimers()
    const times: number[] = []
    stubFetch({
      '/api/stream': () => {
        times.push(Date.now())
        return new Promise<Response>((_resolve, reject) => {
          setTimeout(() => reject(new TypeError('fetch failed')), 31000)
        })
      }
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    const close = client.subscribe(() => undefined)
    await vi.advanceTimersByTimeAsync(31000 + 1000 + 31000 + 2000)
    close()
    expect(times.map(time => time - (times[0] ?? 0))).toEqual([0, 32000, 65000])
  })

  it('resets the delay after a session that lasted 30 seconds', async () => {
    vi.useFakeTimers()
    const times: number[] = []
    let hold: ReadableStreamDefaultController<Uint8Array> | undefined
    stubFetch({
      '/api/stream': () => {
        times.push(Date.now())
        if (times.length !== 2) return sse([])
        return new Response(
          new ReadableStream({
            start(controller): void {
              hold = controller
            }
          }),
          STREAM
        )
      }
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    const close = client.subscribe(() => undefined)
    await vi.advanceTimersByTimeAsync(1000 + 30000)
    hold?.close()
    await vi.advanceTimersByTimeAsync(1000)
    close()
    expect(times.map(time => time - (times[0] ?? 0))).toEqual([0, 1000, 32000])
  })

  it('cancels the body of a refused token before asking again', async () => {
    let cancelled = false
    let calls = 0
    stubFetch({
      '/api/notifications/unread-count': () =>
        ++calls === 1
          ? new Response(
              new ReadableStream({
                cancel(): void {
                  cancelled = true
                }
              }),
              { status: 401 }
            )
          : json({ count: 3 })
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('old', 'new')
    })
    expect(await client.unreadCount()).toBe(3)
    expect(cancelled).toBe(true)
  })

  it('does not reconnect once closed during the delay', async () => {
    vi.useFakeTimers()
    const fetchMock = stubFetch({ '/api/stream': () => sse([]) })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    const close = client.subscribe(() => undefined)
    await vi.advanceTimersByTimeAsync(10)
    close()
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(60000)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('keeps reading when a subscriber throws', async () => {
    stubFetch({
      '/api/stream': () =>
        sse(
          [
            'event: unread_count\ndata: {"count":1}\n\n',
            'event: unread_count\ndata: {"count":2}\n\n'
          ],
          true
        )
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t'),
      reconnectDelay: 1
    })
    const seen: NotificationsEvent[] = []
    const close = client.subscribe(event => {
      seen.push(event)
      throw new Error('broken subscriber')
    })
    try {
      await vi.waitFor(() => expect(seen).toHaveLength(2))
    } finally {
      close()
    }
    expect(seen).toEqual([
      { type: 'unread_count', count: 1 },
      { type: 'unread_count', count: 2 }
    ])
  })

  it('cancels the stream and reconnects when a frame has too many short lines', async () => {
    let opened = 0
    let cancelled = false
    stubFetch({
      '/api/stream': () => {
        if (++opened > 1)
          return sse(['event: unread_count\ndata: {"count":1}\n\n'], true)
        return new Response(
          new ReadableStream({
            start(controller): void {
              controller.enqueue(
                new TextEncoder().encode('data: x\n'.repeat(300000))
              )
            },
            cancel(): void {
              cancelled = true
            }
          }),
          STREAM
        )
      }
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t'),
      reconnectDelay: 1
    })
    const events: NotificationsEvent[] = []
    const close = client.subscribe(event => events.push(event))
    try {
      await vi.waitFor(() => expect(events).toHaveLength(2))
    } finally {
      close()
    }
    expect(cancelled).toBe(true)
  })

  it('reads the three line endings, even a CRLF cut between two chunks', async () => {
    stubFetch({
      '/api/stream': () =>
        sse(
          [
            'event: unread_count\r\ndata: {"count":1}\r\n\r\n',
            'event: unread_count\rdata: {"count":2}\r\r',
            'event: unread_count\ndata: {"count":3}\n\n',
            'event: unread_count\r\ndata: {"count":4}\r',
            '\n\r',
            '\n'
          ],
          true
        )
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    const events: NotificationsEvent[] = []
    const close = client.subscribe(event => events.push(event))
    try {
      await vi.waitFor(() => expect(events).toHaveLength(4))
    } finally {
      close()
    }
    expect(events).toEqual(
      [1, 2, 3, 4].map(count => ({
        type: 'unread_count',
        count
      }))
    )
  })

  it('keeps an unfinished frame across chunks and drops the comments', async () => {
    const comments = ': heartbeat\n'.repeat(200000)
    const fetchMock = stubFetch({
      '/api/stream': () =>
        sse(
          [
            comments,
            'event: unread_',
            'count\ndata: {"cou',
            'nt":7}\n',
            comments,
            '\n'
          ],
          true
        )
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t')
    })
    const events: NotificationsEvent[] = []
    const close = client.subscribe(event => events.push(event))
    try {
      await vi.waitFor(() => expect(events).toHaveLength(1))
    } finally {
      close()
    }
    expect(events).toEqual([{ type: 'unread_count', count: 7 }])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('cancels the stream and reconnects when a line never ends', async () => {
    let opened = 0
    let cancelled = false
    stubFetch({
      '/api/stream': () => {
        if (++opened > 1)
          return sse(['event: unread_count\ndata: {"count":1}\n\n'], true)
        return new Response(
          new ReadableStream({
            start(controller): void {
              controller.enqueue(
                new TextEncoder().encode(`data: ${'x'.repeat(2 * 1024 * 1024)}`)
              )
            },
            cancel(): void {
              cancelled = true
            }
          }),
          STREAM
        )
      }
    })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t'),
      reconnectDelay: 1
    })
    const events: NotificationsEvent[] = []
    const close = client.subscribe(event => events.push(event))
    try {
      await vi.waitFor(() => expect(events).toHaveLength(2))
    } finally {
      close()
    }
    expect(cancelled).toBe(true)
    expect(events).toEqual([
      { type: 'reconnected' },
      { type: 'unread_count', count: 1 }
    ])
  })

  it('stops reading once closed', async () => {
    const fetchMock = stubFetch({ '/api/stream': () => sse([]) })
    const client = createNotificationsClient({
      url: URL_,
      getAccessToken: tokens('t'),
      reconnectDelay: 1
    })
    const close = client.subscribe(() => undefined)
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    close()
    const calls = fetchMock.mock.calls.length
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(fetchMock.mock.calls.length).toBe(calls)
  })
})
