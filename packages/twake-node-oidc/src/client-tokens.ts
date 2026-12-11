import * as client from 'openid-client'

import { discover, type ClientOptions } from './discovery.js'

export interface ClientTokensOptions extends ClientOptions {
  // The scope the service called asks for.
  scope: string
}

export interface ClientTokens {
  // An access token of the client itself, kept until shortly before it expires.
  get: () => Promise<string>
  // Calls `send` with a token. When the service answers that it refuses it
  // (a 401 by default), calls once more with a new token and returns that answer.
  withToken: <T>(
    send: (accessToken: string) => Promise<T>,
    refused?: (answer: T) => boolean
  ) => Promise<T>
}

// A token is asked again this long before it expires, so it does not expire on
// its way. One without expires_in is taken to live a minute.
const TOKEN_MARGIN_MS = 30_000
const TOKEN_DEFAULT_SECONDS = 60

function unauthorized(answer: unknown): boolean {
  return answer instanceof Response && answer.status === 401
}

// Tokens the backend gets for itself with client credentials, to call another
// service as itself rather than as a user.
export async function discoverClientTokens(
  options: ClientTokensOptions
): Promise<ClientTokens> {
  const config = await discover(options)
  let current: { token: string; renewAt: number } | null = null
  // One grant at a time: parallel calls would each open an SSO session.
  let granting: Promise<string> | null = null

  function get(): Promise<string> {
    if (current && Date.now() < current.renewAt) {
      return Promise.resolve(current.token)
    }
    granting ??= client
      .clientCredentialsGrant(config, { scope: options.scope })
      .then(response => {
        const lifetimeMs =
          (response.expiresIn() ?? TOKEN_DEFAULT_SECONDS) * 1000
        current = {
          token: response.access_token,
          // A lifetime under the margin would renew on every call.
          renewAt:
            Date.now() + Math.max(lifetimeMs - TOKEN_MARGIN_MS, lifetimeMs / 2)
        }
        return response.access_token
      })
      .finally(() => {
        granting = null
      })
    return granting
  }

  return {
    get,
    async withToken<T>(
      send: (accessToken: string) => Promise<T>,
      refused: (answer: T) => boolean = unauthorized
    ): Promise<T> {
      const token = await get()
      const answer = await send(token)
      if (!refused(answer)) return answer
      // A request sent alongside may have renewed it already.
      if (current?.token === token) current = null
      return send(await get())
    }
  }
}
