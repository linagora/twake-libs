# Decisions

Decisions taken on @linagora/twake-websocket, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-10-13, [Architecture] The connection popups live in twake-websocket

- Decision: twake-websocket ships the snackbars of the connection (`WebSocketErrorSnackbar`, `WebSocketStatusSnackbar`), so every app shows the same ones; `@linagora/twake-mui` and `twake-i18n` are optional peer dependencies, for apps that use the connection without them.
- Decided by: zatteo, [review comment](https://github.com/linagora/twake-libs/pull/31#issuecomment-6139351081) and [peer dependencies](https://github.com/linagora/twake-libs/pull/31#discussion_r4255234777); the team, 2026-11-23, as reported by Camille Moussu
- Why: the apps must behave alike when the connection fails, and React is already a peer dependency.
- Scope: desktop and mobile, every app that uses twake-websocket.

## 2026-11-23, [UX] A sleeping tab shows no connection error

- Decision: the connection clears its error once the socket is open again and reconnects when the tab becomes visible; `WebSocketErrorSnackbar` shows an error only when it lasts 5 seconds with the tab visible.
- Decided by: Camille Moussu, [linagora/twake-calendar-frontend#2171](https://github.com/linagora/twake-calendar-frontend/issues/2171)
- Why: a tab left asleep loses its socket and reconnects on wake-up, so its error is not a connection failure the user must hear about.
- Scope: desktop and mobile, every app that uses twake-websocket.

## 2026-11-25, [Tech] The published ESM loads in Node

- Decision: the package compiles with the `nodenext` module resolution, so every relative import names its `.js` file (`./folder/index.js` for a folder). `import('@linagora/twake-websocket')` works in plain Node, and apps load the package in Vitest and Jest without transforming it.
- Decided by: Crash-- (CTO), 2026-11-25, [linagora/twake-ui#274](https://github.com/linagora/twake-ui/issues/274)
- Why: Node refuses an ES module import without its extension, so each app had to list the package among the dependencies its tests transform.
- Scope: the build output of the package.

## 2026-12-01, [Architecture] The snackbars load from their own entry point

- Decision: the connection snackbars are exported from `@linagora/twake-websocket/components`, not from the package root, so `import('@linagora/twake-websocket')` never loads `@linagora/twake-mui` or `twake-i18n`.
- Decided by: agent ([linagora/twake-libs#31](https://github.com/linagora/twake-libs/pull/31), after a [CodeRabbit review comment](https://github.com/linagora/twake-libs/pull/31#discussion_r4742398720)), to be confirmed by zatteo
- Why: an optional peer dependency imported from the root fails the import of every app that leaves it out, which breaks the two entries above on optional peers and on loading in Node.
- Scope: the public entry points of the package.

## 2026-12-11, [Tech] The tests run on jsdom 31

- Decision: the tests of the package run on jsdom `^31.2.0` (the exact pin on 24.1.0 goes too).
- Decided by: Crash-- (CTO), 2026-12-11
- Why: jsdom 31 drops the selector and style engines of jsdom 26 (nwsapi, cssstyle), which made the `getByRole` queries of Testing Library slow on the larger suites. On the small suites of this package the run time does not change, so the gain here is alignment with the apps.
- Scope: the tests of the package; no published code changes. Applied to the seven jsdom packages of the monorepo at once.
