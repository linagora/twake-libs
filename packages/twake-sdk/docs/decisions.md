# Decisions

Decisions taken on @linagora/twake-sdk, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-11-25, [Tech] The published ESM loads in Node

- Decision: the package compiles with the `nodenext` module resolution, so every relative import names its `.js` file (`./folder/index.js` for a folder). `import('@linagora/twake-sdk')` works in plain Node, and apps load the package in Vitest and Jest without transforming it.
- Decided by: Crash-- (CTO), 2026-11-25, [linagora/twake-ui#274](https://github.com/linagora/twake-ui/issues/274)
- Why: Node refuses an ES module import without its extension, so each app had to list the package among the dependencies its tests transform.
- Scope: the build output of the package.

## 2026-11-30, [Tech] Intents V2: one frame per service app, JSON-RPC over postMessage

- Decision: the SDK carries both halves of intents V2. `createIntentClient` opens a channel (`POST /intents/channels`) at the first intent to an app, keeps its frame for the page in a closed `<dialog class="twake-intent-dialog">` on `body`, opened as a modal when the host sends `show`, and routes the later intents of that app to it from the list the stack returned. `serveIntents` answers them in the app's intents host. Messages are JSON-RPC 2.0 objects over `window.postMessage`: one method `intent`, notifications `ready`, `show`, `resize`, `cancel`. cozy-interapp stays V1 only, and there is no automatic fallback to V1: the caller gets `no_intents_host`.
- Decided by: Théo Poizat, design of intents V2, 2026-11-30
- Why: a V1 intent pays a stack call and a full load of the service each time; a page opening email after email pays them once.
- Scope: `src/intents/`. Callers: Mail web first; cozy apps use the same client.

## 2026-11-30, [Tech] Intents V2: details left open by the design

- Decision: error codes `-32000` failed, `-32001` cancelled, `-32002` busy, `-32601` no handler. Two host notifications beyond the design: `progress` (an upload reports its progress, which resets the caller's timeout, as V1 `sendResult` did) and `closed` (sent on `pagehide`). The 30s timeout of a headless request counts silence, not total time, so a long upload that reports progress does not fail; callers may pass their own `timeout`. `show` and `resize` carry the request `id`; `resize` carries `width` and `height` in pixels. A cancelled request rejects with `IntentError('cancelled')`, not `null` as in V1. Escape is handled by the host: with the focus in the frame, the client page never gets the key, so `serveIntents` cancels the request on screen unless the app took the Escape (seen on the devbox, 2026-11-30).
- Decided by: agent (proof of concept of intents V2), to be confirmed by Théo Poizat
- Why: the design left the codes and the params open; Drive's UPLOAD has no screen but takes longer than 30s for large files, and Mail shows its progress.
- Scope: `src/intents/protocol.ts`.

## 2026-11-30, [Tech] Intents V2 logs behind a localStorage key

- Decision: the client and the host of intents V2 log each message sent, received or ignored with `console.debug` when `localStorage['twake-sdk:debug']` is `'true'`, read at each message; nothing is logged otherwise.
- Decided by: Théo Poizat, 2026-11-30, to follow the postMessage traffic while testing on the devbox
- Why: the DevTools do not show postMessage traffic, and the two halves run in different origins.
- Scope: `src/intents/debug.ts`.
