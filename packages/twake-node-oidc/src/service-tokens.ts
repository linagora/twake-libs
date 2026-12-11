import * as client from 'openid-client'

import { cachedCheck, type CacheOptions } from './authenticator.js'
import { discover, type ClientOptions } from './discovery.js'

// An access token another service got for itself with client credentials.
export interface ServiceToken {
  // The client the token was granted to, when the SSO names it.
  clientId: string | null
  scopes: string[]
  expiresAt: Date
}

// Resolves to null for a token the SSO says is not active; rejects when the
// SSO cannot be asked, or with TooManyNewTokensError when too many unknown
// tokens wait for a check.
export type CheckServiceToken = (
  accessToken: string
) => Promise<ServiceToken | null>

// Checks the tokens of the services that call this backend as themselves. A
// service token has no user, so introspection alone decides, and the scope
// says what the caller may do.
export async function connectServiceTokens(
  options: ClientOptions &
    Pick<CacheOptions, 'newTokenChecks' | 'newTokensWaiting'>
): Promise<CheckServiceToken> {
  const config = await discover(options)
  return cachedCheck(async accessToken => {
    const token = await client.tokenIntrospection(config, accessToken)
    if (
      !token.active ||
      token.exp === undefined ||
      token.exp * 1000 <= Date.now()
    ) {
      return null
    }
    return {
      clientId: token.client_id ?? null,
      scopes: token.scope?.split(' ').filter(Boolean) ?? [],
      expiresAt: new Date(token.exp * 1000)
    }
  }, options)
}
