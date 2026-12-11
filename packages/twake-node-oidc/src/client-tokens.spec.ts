import { afterEach, describe, expect, it, vi } from 'vitest'

import { discoverClientTokens, type ClientTokens } from './client-tokens.js'

const ISSUER = 'https://sso.test/'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function setUp(
  expiresIn?: number
): Promise<{ tokens: ClientTokens; grants: URLSearchParams[] }> {
  const grants: URLSearchParams[] = []
  vi.stubGlobal('fetch', (url: string, init: RequestInit = {}) => {
    if (url === `${ISSUER}oauth2/token`) {
      // Raw, like LemonLDAP before 2.23 reads them.
      const credentials = atob(
        new Headers(init.headers)
          .get('authorization')
          ?.replace(/^Basic /, '') ?? ''
      )
      if (credentials !== 'twake-dashboard:secret-1') {
        return Promise.resolve(json({ error: 'invalid_client' }, 401))
      }
      grants.push(new URLSearchParams(init.body as URLSearchParams))
      return Promise.resolve(
        json({
          access_token: `token-${String(grants.length)}`,
          token_type: 'Bearer',
          ...(expiresIn === undefined ? {} : { expires_in: expiresIn })
        })
      )
    }
    return Promise.resolve(
      json({ issuer: ISSUER, token_endpoint: `${ISSUER}oauth2/token` })
    )
  })
  const tokens = await discoverClientTokens({
    issuer: new URL(ISSUER),
    clientId: 'twake-dashboard',
    clientSecret: 'secret-1',
    scope: 'twake-quota:operator'
  })
  return { tokens, grants }
}

describe('get', () => {
  it('gets one token with client credentials and the scope, and keeps it', async () => {
    const { tokens, grants } = await setUp(3600)

    const got = await Promise.all([tokens.get(), tokens.get()])

    expect(got).toEqual(['token-1', 'token-1'])
    expect(await tokens.get()).toBe('token-1')
    expect(grants).toHaveLength(1)
    expect(grants[0]?.get('grant_type')).toBe('client_credentials')
    expect(grants[0]?.get('scope')).toBe('twake-quota:operator')
  })

  it('asks again for a token 30 seconds before it expires', async () => {
    const { tokens } = await setUp(3600)
    vi.useFakeTimers({ toFake: ['Date'] })
    await tokens.get()

    vi.setSystemTime(Date.now() + 3569_000)
    expect(await tokens.get()).toBe('token-1')
    vi.setSystemTime(Date.now() + 2_000)
    expect(await tokens.get()).toBe('token-2')
  })

  it('keeps a token living under 30 seconds for half its life', async () => {
    const { tokens } = await setUp(10)
    vi.useFakeTimers({ toFake: ['Date'] })
    await tokens.get()

    vi.setSystemTime(Date.now() + 4_000)
    expect(await tokens.get()).toBe('token-1')
    vi.setSystemTime(Date.now() + 2_000)
    expect(await tokens.get()).toBe('token-2')
  })

  it('keeps a token without expires_in for 30 seconds', async () => {
    const { tokens } = await setUp()
    vi.useFakeTimers({ toFake: ['Date'] })
    await tokens.get()

    vi.setSystemTime(Date.now() + 29_000)
    expect(await tokens.get()).toBe('token-1')
    vi.setSystemTime(Date.now() + 2_000)
    expect(await tokens.get()).toBe('token-2')
  })

  it('asks again after a grant failed', async () => {
    const { tokens } = await setUp(3600)
    const fetch = globalThis.fetch
    vi.stubGlobal('fetch', () => Promise.reject(new Error('down')))
    await expect(tokens.get()).rejects.toThrow()
    vi.stubGlobal('fetch', fetch)

    expect(await tokens.get()).toBe('token-1')
  })
})

describe('withToken', () => {
  it('sends the kept token', async () => {
    const { tokens } = await setUp(3600)
    const send = vi.fn((token: string) => Promise.resolve(json({ token })))

    const answer = await tokens.withToken(send)

    expect(answer.status).toBe(200)
    expect(send).toHaveBeenCalledExactlyOnceWith('token-1')
  })

  it('sends once more with a new token when the first is answered 401', async () => {
    const { tokens } = await setUp(3600)
    const send = vi.fn((token: string) =>
      Promise.resolve(json({}, token === 'token-1' ? 401 : 200))
    )

    const answer = await tokens.withToken(send)

    expect(answer.status).toBe(200)
    expect(send.mock.calls).toEqual([['token-1'], ['token-2']])
    expect(await tokens.get()).toBe('token-2')
  })

  it('returns the second 401 rather than asking again', async () => {
    const { tokens, grants } = await setUp(3600)
    const send = vi.fn(() => Promise.resolve(json({}, 401)))

    const answer = await tokens.withToken(send)

    expect(answer.status).toBe(401)
    expect(send).toHaveBeenCalledTimes(2)
    expect(grants).toHaveLength(2)
  })

  it('does not renew on a 403, which a new token would get too', async () => {
    const { tokens } = await setUp(3600)
    const send = vi.fn(() => Promise.resolve(json({}, 403)))

    const answer = await tokens.withToken(send)

    expect(answer.status).toBe(403)
    expect(send).toHaveBeenCalledOnce()
  })

  it('reads a refusal from any answer', async () => {
    const { tokens } = await setUp(3600)
    const send = vi.fn((token: string) =>
      Promise.resolve({ refused: token === 'token-1' })
    )

    const answer = await tokens.withToken(send, ({ refused }) => refused)

    expect(answer).toEqual({ refused: false })
  })

  it('keeps a token another request renewed meanwhile', async () => {
    const { tokens, grants } = await setUp(3600)
    let renewed = false
    const send = vi.fn(async (token: string) => {
      if (token === 'token-1' && !renewed) {
        renewed = true
        // Another request got token-1 refused and renewed it.
        await tokens.withToken(other =>
          Promise.resolve(json({}, other === 'token-1' ? 401 : 200))
        )
      }
      return json({}, token === 'token-1' ? 401 : 200)
    })

    await tokens.withToken(send)

    expect(send.mock.calls).toEqual([['token-1'], ['token-2']])
    expect(grants).toHaveLength(2)
  })
})
