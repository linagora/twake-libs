# Decisions

Decisions taken on @linagora/twake-rsbuild-config, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-12-30, [Architecture] One Rsbuild configuration for the Twake apps, extended by the Cozy one

- Decision: the Rsbuild configuration shared by the Twake apps lives in this package. `rsbuild-config-cozy-app` starts with its base and keeps what only Cozy apps need; the apps that are not Cozy apps use this package directly.
- Decided by: Crash-- (CTO), 2026-12-30
- Why: the Twake apps copy the same pieces of configuration into each repository, and the Cozy configuration holds too much that is Cozy only to be used by them.
- Scope: this package, rsbuild-config-cozy-app, Twake Mail.

## 2026-12-30, [Tech] A piece enters the package once two apps use it

- Decision: the package holds only what Twake Mail uses and another app copies today. The base, which every app takes, is the React plugin with its defaults; the `lib-ui` and `lib-sentry` chunks are a separate piece the app adds. The Sentry source maps plugin stays in `@linagora/twake-feedback/rsbuild`.
- Decided by: proposed by the agent, 2026-12-30, to be confirmed by Crash-- (CTO)
- Why: the base must leave the build of a Cozy app such as Drive unchanged, so the hash length, the browsers, the polyfills, SVGR and Stylus stay with each app; a second copy of the Sentry plugin would drift from the first.
- Scope: this package.
