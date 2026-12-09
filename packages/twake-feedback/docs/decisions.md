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
