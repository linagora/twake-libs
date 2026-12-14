# twake-feedback

One feedback icon button for a top bar, the Sentry User Feedback wiring and the translated labels, shared by the Twake applications. The form itself (message, screenshot, annotations, submit) stays Sentry's: the button only opens it.

## Requirements

You need to use Node 24+

## Installation

```bash
npm install @linagora/twake-feedback @sentry/react
```

`@linagora/twake-mui`, `@linagora/twake-icons`, `twake-i18n`, `react` and `react-dom` are peer dependencies. `@sentry/react` (`^11.4.0`) is an optional peer dependency: it is only imported by `@linagora/twake-feedback/sentry`, so an app that plugs the button on something else never loads it.

## Usage

The app creates the integration in `Sentry.init`, then renders the button in its top bar, under its `I18n` and `TwakeMuiThemeProvider`:

```tsx
import * as Sentry from '@sentry/react'
import { FeedbackBarButton, getFeedbackLabels } from '@linagora/twake-feedback'
import {
  attachFeedback,
  makeFeedbackIntegration
} from '@linagora/twake-feedback/sentry'

const feedback = makeFeedbackIntegration()

Sentry.init({ dsn, integrations: [feedback] })

const AppFeedback = ({ lang }: { lang: string }) => {
  // Memoized: a new function detaches the form and closes it if it is open
  const attach = useCallback(
    (el: HTMLElement) => attachFeedback(feedback, el, getFeedbackLabels(lang)),
    [lang]
  )

  return <TwakeBar slots={{ right: <FeedbackBarButton attach={attach} /> }} />
}
```

`makeFeedbackIntegration(overrides?)` returns `Sentry.feedbackIntegration` with `autoInject: false`, `enableScreenshot: true`, `showBranding: false`, `showName: false`, `showEmail: true` and `isEmailRequired: false`. `overrides` are any other `feedbackIntegration` options and win over these defaults.

`attachFeedback(integration, el, labels?)` calls `integration.attachTo(el, labels)` and returns its detach function, which also removes the form.

### Props of `FeedbackBarButton`

- `attach(el)`: plugs the form on the button element and returns the function detaching it. The component never imports Sentry, so the app decides what it calls

The button is a plain icon button: it takes the colour of the bar it sits in, in the `slots.right` of `@linagora/twake-bar`'s `TwakeBar` or in the bar of an app.

### Labels

`getFeedbackLabels(lang)` returns the texts of Sentry's form for `en`, `fr`, `de`, `es`, `it`, `ru` and `vi` (`fr-FR` reads as `fr`), English for any other language. The button reads the language from the `I18n` of the app.

## Source maps

`@linagora/twake-feedback/rsbuild` gives an Rsbuild plugin that uploads the source maps of a production build to Sentry, then deletes them from the output. It needs `@sentry/bundler-plugins` (`^11.27.0`) in the app's dev dependencies.

```ts
import { pluginSentrySourceMaps } from '@linagora/twake-feedback/rsbuild'

export default defineConfig({
  plugins: [pluginReact(), pluginSentrySourceMaps({ release })]
})
```

- `release` must be the `release` the app gives to `Sentry.init`: Sentry applies the maps to that release only.
- The upload runs when `SENTRY_URL`, `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` are set. The token is an organization token of Sentry (scope `org:ci`), or a personal one with `project:releases` and `org:read`.
- Without one of them the build makes no source map and logs a warning, so forks and local builds still pass. A failed upload (Sentry out of reach, token refused) logs a warning too, and the build goes on.
- The maps are hidden: the bundle has no `sourceMappingURL` comment, and no map is left to serve.

## Accessibility

- The button is a native `button` named "Something wrong?" (`aria-label`), described by a tooltip on hover and keyboard focus, reachable with the keyboard

## Content Security Policy

Only Sentry's synchronous integration is used: no web worker and no script loaded from a CDN, and the package adds no inline style of its own.
