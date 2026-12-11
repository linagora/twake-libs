import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  connectServiceTokens,
  type CheckServiceToken
} from './service-tokens.js'

const ISSUER = 'https://sso.test/'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  })
}

const now = (): number => Math.floor(Date.now() / 1000)

afterEach(() => {
  vi.unstubAllGlobals()
})

async function setUp(
  tokens: Record<string, Record<string, unknown>> = {}
): Promise<{ check: CheckServiceToken; introspections: () => number }> {
  let introspections = 0
  vi.stubGlobal('fetch', (url: string, init: RequestInit = {}) => {
    if (url === `${ISSUER}oauth2/introspect`) {
      introspections++
      const credentials = atob(
        new Headers(init.headers)
          .get('authorization')
          ?.replace(/^Basic /, '') ?? ''
      )
      if (credentials !== 'twake-quota:secret-1') {
        return Promise.resolve(json({ error: 'invalid_client' }, 401))
      }
      const token =
        init.body instanceof URLSearchParams ? init.body.get('token') : null
      return Promise.resolve(json(tokens[token ?? ''] ?? { active: false }))
    }
    return Promise.resolve(
      json({
        issuer: ISSUER,
        introspection_endpoint: `${ISSUER}oauth2/introspect`
      })
    )
  })
  const check = await connectServiceTokens({
    issuer: new URL(ISSUER),
    clientId: 'twake-quota',
    clientSecret: 'secret-1'
  })
  return { check, introspections: () => introspections }
}

function serviceToken(): Record<string, unknown> {
  return {
    active: true,
    client_id: 'twake-dashboard',
    scope: 'twake-quota:operator openid',
    exp: now() + 300
  }
}

describe('connectServiceTokens', () => {
  it('returns the client and scopes of an active token', async () => {
    const token = serviceToken()
    const { check } = await setUp({ good: token })

    await expect(check('good')).resolves.toEqual({
      clientId: 'twake-dashboard',
      scopes: ['twake-quota:operator', 'openid'],
      expiresAt: new Date(Number(token.exp) * 1000)
    })
  })

  it('takes a token without scope or client as having none', async () => {
    const { check } = await setUp({
      bare: { active: true, exp: now() + 300 }
    })

    await expect(check('bare')).resolves.toMatchObject({
      clientId: null,
      scopes: []
    })
  })

  it.each([
    ['inactive', { active: false }],
    ['expired', { exp: now() - 1 }],
    ['without exp', { exp: undefined }]
  ])('refuses a token %s', async (_case, override) => {
    const { check } = await setUp({
      token: { ...serviceToken(), ...override }
    })

    await expect(check('token')).resolves.toBeNull()
  })

  it('asks the SSO once for a token sent again', async () => {
    const { check, introspections } = await setUp({ good: serviceToken() })

    await Promise.all([check('good'), check('good')])
    await check('good')

    expect(introspections()).toBe(1)
  })
})
