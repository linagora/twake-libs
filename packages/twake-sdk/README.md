# twake-sdk

Platform client for Twake applications: exchanges the SSO id token for a cozy-stack token, refreshes it, and gives access to the platform data (apps, instance, flags, shortcuts, intents).

## Requirements

You need to use Node 24+

## Installation

```bash
npm install @linagora/twake-sdk
```

## Usage

The host owns the SSO (for example with `@linagora/twake-oidc`) and hands the id token to the SDK:

```ts
import { createSdk } from '@linagora/twake-sdk'

const sdk = createSdk({
  platformURL: `https://${userinfo.workplaceFqdn}`,
  idToken: tokenSet.id_token
})

sdk.status // 'waiting' while the token is exchanged, then 'ready'
sdk.onStatusChange(status => render(status))

await sdk.login(renewedIdToken) // when the host renews its id token
sdk.logout() // forgets the tokens, the SSO end_session revokes the OAuth client
```

A host that gets the access token of the platform by its own means gives the SDK a function that returns it, instead of an id token:

```ts
const sdk = createSdk({
  platformURL,
  // 'init' at creation, 'expired' when the platform refuses the token
  getAccessToken: async reason => {
    const accessToken = await loadAccessToken(reason) // the host's own code
    return accessToken ? { accessToken } : null // null: no user
  }
})
```

The SDK then holds that access token only and never refreshes it itself. On `expired` the host gives another one: null, or the refused token again, logs the SDK out. A call of the function that fails is tried again, three times in all. Once `public`, with no user at creation or after a logout, the SDK does not ask the host again: the host creates another SDK when it has a user. The token may come with its `scope`: a linked-app scope (`@io.cozy.apps/<slug>`) names the container app. `idToken` and `getAccessToken` do not go together.

Requests go to the platform with the bearer token. One made while the token given to `createSdk` is on its way waits for it, as long as the SDK is `waiting`. A 401 refreshes the token once and retries:

```ts
const response = await sdk.fetch('/files/io.cozy.files.root-dir')
const root = await sdk.fetchJSON<RootDir>('/files/io.cozy.files.root-dir')
```

Platform data, loaded once per page:

```ts
const apps = await sdk.getApps() // without the apps hidden by the `apps.hidden` flag
const instance = await sdk.getInstance() // email, public_name, diskUsage, diskQuota
const flags = await sdk.getFlags()
const shortcuts = await sdk.getShortcuts() // Home shortcuts
const icon = await sdk.getAppIconURL('drive') // blob URL, revoked by logout
const settings = await sdk.getAppURL('settings', '#/profile') // client URL for standalone apps
const intent = await sdk.createIntent({ action: 'PICK', type: 'io.cozy.files' })
```

The libraries made for cozy-client take the SDK as their client: `stackClient.fetchJSON(method, path, body)` sends the body as JSON.

```ts
import Intents from 'cozy-interapp'

const intents = new Intents({ client: sdk })
```

Tokens stay in memory: a reload exchanges the id token again.

## Notifications

`createNotificationsClient` talks to the notifications service of ADR 077 with the access token of the host app, which the service accepts. It is separate from the platform client: the service is not the user's instance.

```ts
import { createNotificationsClient } from '@linagora/twake-sdk'

const notifications = createNotificationsClient({
  url: 'https://notifications.example.com/api',
  getAccessToken: async () => ({ accessToken: await sso.accessToken() })
})

const { items, next_cursor } = await notifications.list({ read: false })
await notifications.markRead(items[0].id)
const close = notifications.subscribe(event => {
  // unread_count, notification.created, notification.updated, reconnected
})
```

A refused token is asked again once, with the reason `expired`. The stream is read with `fetch`, so the token goes in a header, and it reopens on its own with a growing delay; `reconnected` asks the reader to refetch what it shows.

`createMemoryNotifications` gives the same client in memory, on seed data, for stories and tests. Its `push` adds a notification as the service would.

## Platform requirements

`token_exchange` succeeds when the host requests the `workplaceFqdn` scope, the stack context lists the host's SSO client in `oidc.app_token_exchange`, and the host's container app is installed from the registry.

The first login of a page reads the container app, so the platform updates it from the registry like it does when it serves an app. An update that changes the permissions only goes through when the context lists the container app in `additional_platform_apps`.
