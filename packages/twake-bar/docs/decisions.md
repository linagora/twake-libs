# Decisions

Decisions taken on @linagora/twake-bar, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-11-25, [UI] One "?" for the help of the platform and of the app

- Decision: the bar shows one help button. The help page of the platform (`help_link`, or `fallback.helpLink`) and the entries the host gives in `helpItems` (its support, a bug report) open at once when there is one, else from a menu like the other menus of the bar, "Help center" first.
- Decided by: Crash-- (CTO), [Crash--/twake-mail-frontend#1168](https://github.com/Crash--/twake-mail-frontend/issues/1168)
- Why: an app adding its own help in the `right` slot showed two identical "?" side by side.
- Scope: every app using twake-bar; Twake Mail first.

## 2026-11-25, [Tech] The published ESM loads in Node

- Decision: every relative import names its `.js` file (`./folder/index.js` for a folder), and JSON is imported `with { type: 'json' }`. The package moves to the `nodenext` module resolution, which enforces it, after the release of `@linagora/twake-sdk` ([linagora/twake-libs#85](https://github.com/linagora/twake-libs/pull/85)) and that of `@linagora/twake-mui` ([linagora/twake-ui#274](https://github.com/linagora/twake-ui/issues/274)), whose published types do not load there yet. `import('@linagora/twake-bar')` works in plain Node, and apps load the package in Vitest and Jest without transforming it.
- Decided by: Crash-- (CTO), 2026-11-25, [linagora/twake-ui#274](https://github.com/linagora/twake-ui/issues/274)
- Why: Node refuses an ES module import without its extension, so each app had to list the package among the dependencies its tests transform.
- Scope: the build output of the package.

## 2026-12-11, [Tech] The tests run on jsdom 31

- Decision: the tests of the package run on jsdom `^31.2.0`.
- Decided by: Crash-- (CTO), 2026-12-11
- Why: jsdom 31 drops the selector and style engines of jsdom 26 (nwsapi, cssstyle), which made the `getByRole` queries of Testing Library slow on the larger suites. On the small suites of this package the run time does not change, so the gain here is alignment with the apps.
- Scope: the tests of the package; no published code changes. Applied to the seven jsdom packages of the monorepo at once.

## 2026-12-24, [Product] The calls of Twake Phone show in every app

- Decision: with the `phone` prop, the bar frames the call page of Twake Phone, which holds the line and draws the call window over the app. A call is answered by a click in that window, never by a message of the app. Leaving the app ends the call, and the browser asks before. For this version.
- Decided by: Crash-- (CTO), 2026-12-24. The details (where the window starts, that it stays under the bar, the warning being the one of the browser): default choice made while implementing, not yet confirmed by Quentin Valmori.
- Why: the person's calls follow them in every Twake app, and the app never gets the microphone, the SIP password nor a way to pick up a call.
- Scope: `TwakeBar` (`phone` prop, off without it), `PhoneCalls`, `phone.ts`. The call page and what it says are in [linagora/twake-phone](https://github.com/linagora/twake-phone) (`apps/web/src/barCalls.tsx`).

## 2026-12-25, [UI] The call window is as wide as a small screen

- Decision: below the `sm` width, the call window is as wide as the page, 8px from each side, and moves up and down only. A window that grows stays under the bar, and returns to its place when it shrinks.
- Decided by: default choice made while implementing, not yet confirmed by Quentin Valmori.
- Why: a window of a fixed width went over the left side of a screen of 360px. Twake Phone gives its own call window this width on a small screen.
- Scope: `PhoneCalls`.
