# Decisions

Decisions taken on @linagora/twake-standalone, oldest first. Append only: a decision that changes gets a new entry that replaces the old one and cites it. Entry format: the `twake-decisions` skill of [linagora/twake-guidelines](https://github.com/linagora/twake-guidelines/blob/main/skills/twake-decisions/SKILL.md).

Categories: UX, UI, Product, Architecture, Infra, Tech.

## 2026-11-30, [Architecture] A package without logic of its own

- Decision: the package is named `twake-standalone` and only gives the existing packages to hosts without a bundler, as they are: a React component becomes a custom element, a client keeps its API. A new function goes in the package it belongs to. A package enters only when a host without a bundler needs it in the browser.
- Decided by: Théo Poizat, Claude Code session, 2026-11-30
- Why: the script will also give the client of twake-sdk to the host, so without a rule it would grow into a second API of half of twake-libs.
- Scope: the whole package. First content: `<twake-bar>` of twake-bar and `createSdk` of twake-sdk.

## 2026-11-30, [Architecture] The client is returned to the host, never kept on `window`

- Decision: `Twake.createSdk` returns the client to its caller, and the host gives it to the bar through the `sdk` property of `<twake-bar>`, like `<SdkProvider client={sdk}>`. The script keeps no client in a global.
- Decided by: agent (Claude Code session, 2026-11-30), to be confirmed by Théo Poizat
- Why: one client for the bar and the host means one token exchange and one cache, and a client on `window` would give an authenticated fetch to every script of the page ([ADR 052](https://github.com/linagora/twake-adr/blob/main/adrs/adr-052.md), "On security").
- Scope: the API of the script.

## 2026-11-30, [Tech] The bar renders in a shadow tree

- Decision: `<twake-bar>` renders in a shadow tree. The script uses the `theme` of twake-mui with MUI's `ThemeProvider` directly, so the color scheme goes on a node of the shadow tree (`colorSchemeNode`) and nothing is stored (`storageManager={null}`). Portals (`MuiModal`, `MuiPopover`, `MuiPopper`) open in the shadow tree.
- Decided by: agent (Claude Code session, 2026-11-30), to be confirmed by Théo Poizat
- Why: `TwakeMuiThemeProvider` does not pass these props: it writes `data-theme` on the `<html>` of the host and reads its `localStorage`.
- Scope: `TwakeBarElement.tsx`. The `ThemeProvider` part can go once `TwakeMuiThemeProvider` passes these props.

## 2026-11-30, [Tech] The script declares Inter in the page

- Decision: the script adds the `@font-face` rules of Inter (`@fontsource/inter`, weights 400, 500 and 600) to the `<head>` of the page, and the font files are served next to it, in `static/font/`, found from the URL of the script. The host does not load the font.
- Decided by: Théo Poizat, Claude Code session, 2026-11-30
- Why: a shadow tree cannot declare a font, and a host that forgets Inter would show the bar in the font of the system. Files next to the script, not inside it, so a page only fetches the subsets it shows.
- Scope: the build (`umd` format, `static/font/`) and the deployment: the whole `dist` folder is served, not the script alone.

## 2026-12-02, [Architecture] The API is the element and `createSdk`, not `window.TwakeBar`

- Decision: the script keeps its API, the `<twake-bar>` element and `Twake.createSdk`, and does not add the `window.TwakeBar` object (`mount`, `setCredentials`, `unmount`, `setLocale`, `setTheme`) that [ADR 052](https://github.com/linagora/twake-adr/blob/main/adrs/adr-052.md) described. The ADR is amended to describe this API.
- Decided by: Théo Poizat, Claude Code session, 2026-12-02
- Why: the element covers each entry point of `window.TwakeBar`, and an object over it would be logic of this package (decision of 2026-11-30, "A package without logic of its own").
- Scope: the API of the script and ADR 052.

## 2026-12-02, [Architecture] The `sdk` property of `<twake-bar>` is write only

- Decision: the host gives the client to the `sdk` property of the element, which keeps it in a private field and has no getter.
- Decided by: agent (Claude Code session, 2026-12-02), to be confirmed by Théo Poizat
- Why: the element is in the page, so a getter gave the client, and its authenticated fetch, to every script of the page, as a client on `window` would (decision of 2026-11-30, "The client is returned to the host, never kept on `window`").
- Scope: `TwakeBarElement.tsx`.

## 2026-12-08, [Architecture] No isolation from the scripts of the page

- Decision: the element keeps its state in private fields and gives no client back, so the client is not handed over by accident, but the script claims no isolation from a hostile script of the page. The shadow tree stays open.
- Decided by: agent (Claude Code session, 2026-12-08), to be confirmed by Théo Poizat, after a [review comment](https://github.com/linagora/twake-libs/pull/99#discussion_r4772056103)
- Why: the bar runs in the window of the host, so a script of the page can wrap `fetch` and read the token whatever the element hides. A closed shadow tree would not change that, and only another origin would, which [ADR 052](https://github.com/linagora/twake-adr/blob/main/adrs/adr-052.md) gave up with the iframe ("On security").
- Scope: `TwakeBarElement.tsx` and the README.
