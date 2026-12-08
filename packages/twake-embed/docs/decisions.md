# Decisions

Decisions taken on @linagora/twake-embed, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-12-08, [Architecture] An app reports whether its content left its top

- Decision: `twake-embed:scroll { scrolled }` goes from the app to TwakeSpace, sent on a change only and again to a host that greets later. `watchScroll(target)` reports it from the element the app scrolls in, or the window; `reportScroll(scrolled)` lets an app decide it itself (a conversation that starts at its bottom).
- Decided by: Khaled FERJANI, choosing a header that folds on the scroll of a framed app.
- Why: on a phone TwakeSpace folds its header to one line once its page scrolls, and a framed app scrolls inside its frame, where TwakeSpace cannot see it.
- Scope: @linagora/twake-embed; TwakeSpace reads it.
