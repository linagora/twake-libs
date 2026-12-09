# Decisions

Decisions taken on @linagora/twake-sdk, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-11-25, [Tech] The published ESM loads in Node

- Decision: the package compiles with the `nodenext` module resolution, so every relative import names its `.js` file (`./folder/index.js` for a folder). `import('@linagora/twake-sdk')` works in plain Node, and apps load the package in Vitest and Jest without transforming it.
- Decided by: Crash-- (CTO), 2026-11-25, [linagora/twake-ui#274](https://github.com/linagora/twake-ui/issues/274)
- Why: Node refuses an ES module import without its extension, so each app had to list the package among the dependencies its tests transform.
- Scope: the build output of the package.

## 2026-12-09, [Architecture] A host may give the access token of the platform itself

- Decision: besides an `idToken`, `createSdk` takes a `getAccessToken` function that returns the access token of the platform. The option does not depend on how the host got the token: it knows nothing of `token_exchange` or of a backend.
- Decided by: Théo Poizat, [linagora/twake-libs#104](https://github.com/linagora/twake-libs/pull/104)
- Why: a host may hold an access token of the platform without an id token in its page; the SDK only needs the token, not where it comes from.
- Scope: the options of `createSdk`. `@linagora/twake-bar` and `@linagora/twake-standalone` take the SDK as it is.
