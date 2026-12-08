# twake-standalone

Twake libs for hosts without a bundler (Flutter, external apps): one script with the `<twake-bar>` element of `@linagora/twake-bar` and the client of `@linagora/twake-sdk`. React, twake-mui and every other dependency are inside the script.

This is a proof of concept of [ADR 052, Standalone top bar](https://github.com/linagora/twake-adr/blob/main/adrs/adr-052.md).

## Usage

The host owns the SSO. It creates the client with the user's id token and gives it to the bar:

```html
<script src="twake-standalone.js" integrity="sha384-..."></script>

<twake-bar
  app-slug="mail"
  app-name="Mail"
  app-icon="/icon.svg"
  app-text-icon="/text.svg"
  locale="fr"
  theme="light"
>
  <input slot="search" type="search" />
</twake-bar>

<script type="module">
  const sdk = Twake.createSdk({
    platformURL: `https://${userinfo.workplaceFqdn}`,
    idToken: tokenSet.id_token
  })

  const bar = document.querySelector('twake-bar')
  bar.sdk = sdk
  bar.addEventListener('logout', () => app.logOut())

  // The same client for the host: one token exchange, one cache
  const intent = await sdk.createIntent({
    action: 'PICK',
    type: 'io.cozy.files'
  })
  // When the host renews its id token
  await sdk.login(renewedIdToken)
</script>
```

`Twake.createSdk` is `createSdk` of [`@linagora/twake-sdk`](../twake-sdk/README.md), unchanged. The client is returned to the host and kept nowhere else: do not put it on `window`, where any script of the page could use it. This keeps the client from being handed over by accident; it is not a boundary. The bar runs in the page of the host, so a script of that page can still reach the token, for example by wrapping `fetch`: load only scripts you trust.

### `<twake-bar>`

- Attributes: `app-slug`, `app-name`, `app-icon`, `app-text-icon`, `locale` (default `en`), `theme` (`light` or `dark`, default the theme of the device). The bar follows their changes.
- Properties: `sdk` (write only; without one the bar is off the platform), `fallback` (`helpLink`, `apps`, `user`) and `helpItems`, as the props of [`TwakeBar`](../twake-bar/README.md).
- Event: `logout`, when the user logs out from the bar. The host ends its SSO session.
- Slots: `left` (replaces the home button and the title), `center`, `search`, `right`.

The element is a `3rem` high block. The host places it and keeps that space for it.

### What it does to the page

The bar renders in a shadow tree: the styles of the host do not reach it and its styles do not leave it. Its menus open in the shadow tree too. It does not write to `<html>` or to the storage of the page. Two things are added to the `<head>` of the page:

- the `@font-face` rules of Inter (400, 500, 600), because a shadow tree cannot declare a font. The browser fetches the files it needs from `static/font/`, next to the script;
- the `<style>` of `@linagora/twake-icons` (rules on `.twake-icon*`).

## Deployment

Serve the whole `dist` folder: `twake-standalone.js` and `static/font/`. The script finds its fonts from its own URL, so it can be on another origin than the host. A host with a Content Security Policy allows that origin in `script-src` and `font-src`. Without the fonts the bar falls back to the font of the system.

## Demo

```bash
npm run build -w @linagora/twake-sdk -w @linagora/twake-bar -w @linagora/twake-standalone
python3 -m http.server 4174 -d packages/twake-standalone
```

Then open <http://localhost:4174/demo/>: a page without React, with hostile styles and a fake client.

## Limits of the proof of concept

- `fallback.userMenu` and `showEmailDomainChip` of `TwakeBar` are not exposed.
- No TypeScript types for `window.Twake` and the element.
- The script is 593 kB (176 kB gzipped), plus about 25 kB for each font file the page needs (3 for a Latin page).
- The script is a UMD bundle: on a page with an AMD loader (`define.amd`) it registers as a module instead of running.
- A release of `@linagora/twake-bar` or `@linagora/twake-sdk` does not release this package: its script only changes when it is built again.
- Properties set before the script has loaded are not picked up: wait for `customElements.whenDefined('twake-bar')`.
