# Decisions

Decisions taken on @linagora/twake-feedback, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-11-25, [Tech] The published ESM loads in Node

- Decision: the package compiles with the `nodenext` module resolution, so every relative import names its `.js` file (`./folder/index.js` for a folder), and JSON is imported `with { type: 'json' }`. `import('@linagora/twake-feedback')` works in plain Node once `@linagora/twake-mui` does ([linagora/twake-ui#274](https://github.com/linagora/twake-ui/issues/274)), and apps load the package in Vitest and Jest without transforming it.
- Decided by: Crash-- (CTO), 2026-11-25, [linagora/twake-ui#274](https://github.com/linagora/twake-ui/issues/274)
- Why: Node refuses an ES module import without its extension, so each app had to list the package among the dependencies its tests transform.
- Scope: the build output of the package.

## 2026-12-09, [UX] The feedback button sits in the top bar

- Decision: one icon button for a bar (`slots.right` of TwakeBar or the app's bar) replaces the draggable floating button, which is removed.
- Decided by: Clément Guyon, 2026-12-09
- Why: the floating button covered the content and the composer; the bars already have a slot for app actions.
- Scope: twake-space-chat, twake-space, twake-tasks.

## 2026-12-11, [Tech] The tests run on jsdom 31

- Decision: the tests of the package run on jsdom `^31.2.0`.
- Decided by: Crash-- (CTO), 2026-12-11
- Why: jsdom 31 drops the selector and style engines of jsdom 26 (nwsapi, cssstyle), which made the `getByRole` queries of Testing Library slow on the larger suites. On the small suites of this package the run time does not change, so the gain here is alignment with the apps.
- Scope: the tests of the package; no published code changes. Applied to the seven jsdom packages of the monorepo at once.

## 2026-12-14, [Infra] The source maps upload from the app's build

- Decision: `@linagora/twake-feedback/rsbuild` gives the Rsbuild plugin that uploads hidden source maps to Sentry during the production build, under the release the app gives to `Sentry.init`, then deletes them. Without the four `SENTRY_*` variables the build makes no map and warns.
- Decided by: Crash-- (CTO), 2026-12-14
- Why: the apps build their bundle inside their Dockerfile, and some release images are built outside GitHub Actions, so only the build itself sees every bundle that ships. One plugin keeps the release name, the hidden maps and their deletion the same in every app.
- Scope: the build of the apps that report to Sentry: twake-space-chat, and twake-mail-frontend once it moves to twake-feedback 2.x (it keeps a copy of the plugin until then); no runtime code changes.
