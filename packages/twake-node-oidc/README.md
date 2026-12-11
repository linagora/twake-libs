# twake-node-oidc

Checks the SSO access tokens a Twake Node backend receives, and ends sessions on the SSO's back-channel logout. Also gets the backend its own tokens to call another service, and checks the tokens other services call it with.

## Requirements

You need to use Node 24+

## Installation

```bash
npm install @linagora/twake-node-oidc
```

`fastify` and `drizzle-orm` are optional peers, needed only for the `./fastify` and `./drizzle` entry points.

## Usage

```ts
import Fastify from 'fastify'
import { connectOidc } from '@linagora/twake-node-oidc'
import { drizzleAuthStore } from '@linagora/twake-node-oidc/drizzle'
import { identityOf, registerOidc } from '@linagora/twake-node-oidc/fastify'

const oidc = await connectOidc({
  issuer: new URL(process.env.OIDC_ISSUER),
  clientId: 'twake-tasks-backend',
  clientSecret: process.env.OIDC_CLIENT_SECRET,
  audience: 'twake-tasks',
  store: drizzleAuthStore(db)
})

const app = Fastify()
const requireIdentity = registerOidc(app, oidc)

app.get('/me', { preHandler: requireIdentity }, request => identityOf(request))
```

`requireIdentity` answers:

- 401 with `WWW-Authenticate: Bearer` when the request has no bearer token, and `Bearer error="invalid_token"` when the SSO refuses it or its session was logged out.
- 503 when the SSO cannot be reached, when its client settings refuse everyone (see below), or with `Retry-After: 1` when too many unknown tokens are already waiting for a check.

Otherwise it puts the caller on `request.identity`:

```ts
interface Identity {
  subject: string
  userId: string // the LDAP entryUUID
  email: string
  name: string | null
  sessionId: string
  expiresAt: Date
  organizationId: string | null // null for a B2C user
  organizationRole: 'owner' | 'admin' | 'moderator' | 'member' | null
}
```

## How a token is checked

- The token is introspected and the userinfo fetched in parallel. It must be active, unexpired, carry `audience` in its `aud`, and its userinfo must hold `sub`, `sid`, `uuid` and `email`.
- That takes two settings on the SSO: the backend's client and the frontend's client use the same user ID attribute, so introspection and userinfo name the same `sub`, and the frontend's client exports `uuid`, `email` and `sid`. An active token that fails either is logged and answered 503: those settings would refuse every user.
- An accepted token is kept for 60 seconds, or until it expires if sooner. A refused one is remembered for 60 seconds, so sending it again does not reach the SSO.
- Requests sent together with the same new token share one check. At most `newTokenChecks` (10) unknown tokens are checked at once, `newTokensWaiting` (100) more wait, and the rest get a 503. Tokens seen before never wait. The limit is per replica and anyone can fill it, so rate-limit requests per IP at the ingress.
- The client credentials go in a raw Basic header, which every LemonLDAP version reads, as long as the client id and secret hold no `%` or `:` (LemonLDAP 2.23 and later would decode a `%`). An `http:` issuer is accepted, for a local stack.

## Back-channel logout

`registerOidc` adds `POST /auth/backchannel-logout`, under the prefix of the Fastify context it is given. Register that URL as the back-channel logout URI of the SSO client the frontend signs in with, whose client id is `audience`: the logout token carries it in `aud`. A valid logout token revokes its `sid` for 24 hours, and every token of that session is then refused, even one already kept. A logout token issued more than 5 minutes ago is refused.

LemonLDAP puts the `sid` in the logout token only when "Session required" is checked on that client (`oidcRPMetaDataOptionsLogoutSessionRequired`). Without it the route answers 400, and LemonLDAP reports a logout error to the user.

Where revocations live:

- `drizzleAuthStore(db)` keeps them in the `oidc_revoked_sessions` table, so every replica sees them. Export `oidcRevokedSessions` from the service's drizzle schema so its migrations create the table.
- `memoryAuthStore()` keeps them in the process, for a single replica or tests.
- Anything implementing `AuthStore` (`isRevoked`, `revoke`) works too.

## Service tokens

A service token is one a backend gets for itself with the client credentials grant, to call another service as itself rather than as a user. It has no user, so the service called checks it by introspection alone, and its scope says what the caller may do.

### Calling a service

```ts
import { discoverClientTokens } from '@linagora/twake-node-oidc'

const quotaTokens = await discoverClientTokens({
  issuer: new URL(process.env.OIDC_ISSUER),
  clientId: 'twake-dashboard',
  clientSecret: process.env.QUOTA_CLIENT_SECRET,
  scope: 'twake-quota:operator'
})

const response = await quotaTokens.withToken(token =>
  fetch(url, { headers: { authorization: `Bearer ${token}` } })
)
```

- A token is kept until 30 seconds before it expires, one living under a minute for half its life, and one without `expires_in` for 30 seconds.
- Calls made together while no token is kept share one grant: each grant opens a session on the SSO.
- `withToken` sends again, once, with a new token when the service answers 401: the token expired or was revoked. A second 401 is returned as is. Pass a second argument to read the refusal from an answer that is not a `Response`, as in `withToken(send, answer => answer.status === 401)`.
- A 403 is not retried: a new token would carry the same scope.
- `get()` returns the kept token, for a caller that handles the refusal itself.

On LemonLDAP, the client needs the client credentials grant allowed, and the scope among the scopes it may ask for.

### Being called by a service

```ts
import { connectServiceTokens } from '@linagora/twake-node-oidc'
import { requireServiceScope } from '@linagora/twake-node-oidc/fastify'

const checkServiceToken = await connectServiceTokens({
  issuer: new URL(process.env.OIDC_ISSUER),
  clientId: 'twake-quota',
  clientSecret: process.env.OIDC_CLIENT_SECRET
})

app.put(
  '/organizations/:id/limits',
  {
    preHandler: requireServiceScope(checkServiceToken, ['twake-quota:operator'])
  },
  handler
)
```

`requireServiceScope` lets a request through when its token carries one of the scopes, and answers:

- 401 with `WWW-Authenticate: Bearer` when there is no bearer token, and `Bearer error="invalid_token"` when the token is inactive, expired or has no `exp`.
- 403 with `Bearer error="insufficient_scope"` when the token lacks every scope given.
- 503 when the SSO cannot be reached, or with `Retry-After: 1` when too many unknown tokens wait, as for user tokens.

Introspection is cached, shared and bounded as for user tokens (see above). `checkServiceToken` resolves to the token's `clientId`, `scopes` and `expiresAt`, or null, for a service that checks scopes itself.

Any active token holding the scope passes, a user's included, so give the scope only to the service clients meant to call.

## Tests

`@linagora/twake-node-oidc/testing` stands in for the SSO in route tests:

```ts
import {
  anIdentity,
  aServiceToken,
  fakeOidc
} from '@linagora/twake-node-oidc/testing'

const requireIdentity = registerOidc(
  app,
  fakeOidc(token => (token === 'alice' ? anIdentity() : null))
)

const requireOperator = requireServiceScope(
  token =>
    Promise.resolve(
      token === 'dashboard'
        ? aServiceToken({ scopes: ['twake-quota:operator'] })
        : null
    ),
  ['twake-quota:operator']
)
```
