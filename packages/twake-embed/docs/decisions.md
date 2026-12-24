# Decisions

Decisions taken on @linagora/twake-embed, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-12-08, [Architecture] An app reports whether its content left its top

- Decision: `twake-embed:scroll { scrolled }` goes from the app to TwakeSpace, sent on a change only and again to a host that greets later. `watchScroll(target)` reports it from the element the app scrolls in, or the window; `reportScroll(scrolled)` lets an app decide it itself (a conversation that starts at its bottom).
- Decided by: Khaled FERJANI, choosing a header that folds on the scroll of a framed app.
- Why: on a phone TwakeSpace folds its header to one line once its page scrolls, and a framed app scrolls inside its frame, where TwakeSpace cannot see it.
- Scope: @linagora/twake-embed; TwakeSpace reads it.

## 2026-12-11, [Tech] The tests run on jsdom 31

- Decision: the tests of the package run on jsdom `^31.2.0` (the exact pin on 24.1.0 goes too).
- Decided by: Crash-- (CTO), 2026-12-11
- Why: jsdom 31 drops the selector and style engines of jsdom 26 (nwsapi, cssstyle), which made the `getByRole` queries of Testing Library slow on the larger suites. On the small suites of this package the run time does not change, so the gain here is alignment with the apps.
- Scope: the tests of the package; no published code changes. Applied to the seven jsdom packages of the monorepo at once.

## 2026-12-23, [Architecture] A framed app asks its host to call a contact

- Decision: `twake-embed:call { name, numbers }` goes from the app to its host. Each number has a `kind`, `extension` or `public`, and its value as the contact holds it. The host picks the number and checks it, and takes the message only from the origins it trusts with calls.
- Decided by: Khaled FERJANI, in [ADR 081](https://github.com/linagora/twake-adr/pull/18).
- Why: Twake Phone frames the contacts, and a call starts on the message alone. Being allowed to frame or be framed is not enough to make someone's phone call.
- Scope: @linagora/twake-embed; Contacts sends it, Twake Phone reads it, TwakeSpace drops it.

## 2026-12-24, [Architecture] A host asks a framed app who has a number

- Decision: `twake-embed:lookup { id, number }` goes from the host to the app, which answers `twake-embed:lookup-done { id, name }`. The name is null when the app knows no single contact with that number. The app answers with names only when it lists its hosts in `hostOrigins`, and only to the host that asked. A question asked before the app can look waits for it, instead of a null that would mean nobody has the number.
- Decided by: default choice made while implementing, not yet confirmed by Khaled FERJANI.
- Why: Twake Phone shows who calls from outside the organisation, and the contacts of a user stay in Contacts. The two apps meet in the browser, so no backend calls another one. The names of a user's contacts are personal data, so being framed is not enough to read them.
- Scope: @linagora/twake-embed; Twake Phone asks, Contacts answers.
