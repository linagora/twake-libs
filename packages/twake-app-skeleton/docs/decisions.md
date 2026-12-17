# Decisions

Decisions taken on @linagora/twake-app-skeleton, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-11-25, [Architecture] The loading skeletons of the Twake apps live here, one folder per app

- Decision: the skeleton an app shows while another Twake app loads in a frame (first the Twake Drive picker) lives in this package, one folder and one entry point per app (`@linagora/twake-app-skeleton/drive`), drawn with `@linagora/twake-mui` and the theme only. The Drive one is the `PickerSkeleton` of Twake Calendar ([linagora/twake-calendar-frontend at a87df3f](https://github.com/linagora/twake-calendar-frontend/blob/a87df3fd1425298ceef2d90235242b185c2f8502/common/src/features/Tdrive/components/PickerSkeleton.tsx)), its logotype and icons taken from `@linagora/twake-icons`.
- Decided by: Crash-- (CTO), [Crash--/twake-mail-frontend#1167](https://github.com/Crash--/twake-mail-frontend/issues/1167)
- Why: Mail and Calendar open the same Drive picker and should show the same skeleton while it loads.
- Scope: Twake Mail and Twake Calendar, the Drive picker dialog.

## 2026-12-11, [Tech] The tests run on jsdom 31

- Decision: the tests of the package run on jsdom `^31.2.0`.
- Decided by: Crash-- (CTO), 2026-12-11
- Why: jsdom 31 drops the selector and style engines of jsdom 26 (nwsapi, cssstyle), which made the `getByRole` queries of Testing Library slow on the larger suites. On the small suites of this package the run time does not change, so the gain here is alignment with the apps.
- Scope: the tests of the package; no published code changes. Applied to the seven jsdom packages of the monorepo at once.

## 2026-12-15, [UI] The Calendar skeleton is the form of the intent at its size and in its colours

- Decision: `CalendarEventSkeleton` takes its sizes, texts and colours from the form Twake Calendar shows in the frame of the intent `CREATE io.cozy.calendar.events` (`EmbeddedForm` of `EventModal`), measured at the width of the frame (570 px) and on a phone, not from the design: it draws on `background.default`, keeps the colours of the Visio and Drive icons, draws the title and participants fields and the buttons (close, More options, Save) as disabled ones of twake-mui (the form cannot be used yet), and draws the Material icons of Calendar (copied, as `@mui/icons-material` is no dependency of the package). Given the start of the event (`start`, `end`, `timeZone`, `locale`), it writes the date as Calendar does. Replaces, for Calendar, the greyed controls and the icons of `@linagora/twake-icons` of the entry of 2026-11-25.
- Decided by: Eriikah, [linagora/twake-libs#116](https://github.com/linagora/twake-libs/issues/116)
- Why: the skeleton should look like the intent that replaces it, with no jump in layout, spacing, type or colour, and show the date the form opens with.
- Scope: the Calendar skeleton; the Drive and Mail skeletons are unchanged.
