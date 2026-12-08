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

Requests go to the platform with the bearer token. A 401 refreshes the token once and retries:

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

## Intents V2

One frame per service app, opened by the first intent to that app and kept for the page: later intents to the same app are `postMessage` requests to it, with no call to the stack. The stack must have `POST /intents/channels`, and the service app an `intents_host` in its manifest.

### Calling an intent

```ts
import { createIntentClient, IntentError } from '@linagora/twake-sdk'

// sdk.stackClient, or the stack client of cozy-client
const intents = createIntentClient({ client: sdk.stackClient, title: 'Twake Drive' })

const found = await intents.request('LOOKUP', 'io.cozy.files', { references })

try {
  const files = await intents.request('PICK', 'io.cozy.files', pickerConfig, {
    onShow: () => hideMyLoadingState()
  })
} catch (error) {
  if (error instanceof IntentError && error.code === 'cancelled') return
  if (error instanceof IntentError && error.code === 'no_intents_host') {
    // the service only serves V1 intents: use cozy-interapp
  }
  throw error
}
```

- The frame sits in a closed `<dialog class="twake-intent-dialog">` appended to `body`. The service decides when it shows: the dialog then opens as a modal (backdrop, focus trap and Escape from the browser), and closes with the answer. Style it with CSS on that class; it is full screen under 768px.
- The frame is never moved: moving an iframe reloads it. It cannot go inside a dialog of the caller.
- Options of `request`: `signal` (aborting it cancels the request), `timeout` (milliseconds a headless request may stay silent, 30s by default, reset by each progress), `onShow`, `onProgress`.
- Errors are `IntentError`s with a `code`: `cancelled`, `busy` (another request of the app is on screen), `timeout`, `channel_closed` (the host went away or never got ready), `method_not_found`, `failed`, and from the stack `no_service` (`availableApps` lists the registry apps that would serve it) or `no_intents_host`. Failed requests are not replayed; the next one opens a new channel.
- `dispose()` removes the frames.

### Serving intents

The page at the app's `intents_host`:

```ts
import { serveIntents, IntentError } from '@linagora/twake-sdk'

serveIntents({
  handlers: [
    { action: 'LOOKUP', type: 'io.cozy.files', handle: ({ data, caller }) => lookUp(data, caller) },
    {
      action: 'PICK',
      type: 'io.cozy.files',
      handle: request =>
        new Promise((resolve, reject) => {
          // request.show() once the screen is ready; it throws `busy` while another one is shown
          mountPicker(request, { onPick: resolve, onClose: () => reject(new IntentError('cancelled', 'Closed')) })
          request.signal.addEventListener('abort', unmountPicker)
        })
    }
  ]
})
```

- `caller` (`slug` and `origin`) comes from the channel the stack inlined in the page, never from a message. Authorization is the handler's code.
- `request.signal` aborts when the user dismisses the dialog (the client then gets `cancelled`) or once the request is answered.
- `request.progress(data)` reaches the caller's `onProgress` and resets its timeout; `request.resize({ width, height })` sizes the dialog.
- Escape pressed in the host cancels the request on screen (the keys of the frame never reach the client page), unless a dialog of the app already handled it (`preventDefault` or `stopPropagation`).

### Debugging

`localStorage.setItem('twake-sdk:debug', 'true')` logs each message with `console.debug` (Verbose level in Chrome), on both sides: in the caller page as `[twake-sdk intents client]` and in the frame as `[twake-sdk intents host]` (pick the frame in the context menu of the console, or turn it on in the service app's own tab, the storage being per origin). `→` sent, `←` received, `✗` ignored (wrong origin or window). The key is read at each message: no reload needed.

### Protocol

JSON-RPC 2.0 objects over `window.postMessage`, each side checking the other's origin and window. One method, `intent`, with `{ action, type, data }` params. Notifications: `ready` (`{ version }`), `show`, `resize`, `progress` and `closed` (`pagehide`) from the host, `cancel` from the client; all but `ready` and `closed` carry the request `id` in their params. Error codes: `-32000` failed, `-32001` cancelled, `-32002` busy, `-32601` no handler.

## Platform requirements

`token_exchange` succeeds when the host requests the `workplaceFqdn` scope, the stack context lists the host's SSO client in `oidc.app_token_exchange`, and the host's container app is installed from the registry.

The first login of a page reads the container app, so the platform updates it from the registry like it does when it serves an app. An update that changes the permissions only goes through when the context lists the container app in `additional_platform_apps`.
