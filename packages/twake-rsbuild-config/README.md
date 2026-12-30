# twake-rsbuild-config

The Rsbuild configuration shared by the Twake applications, in pieces that an app merges into its own `rsbuild.config.ts`.

## Requirements

You need to use Node 24 and `@rsbuild/core` 2, from 2.4.0.

## Installation

```bash
npm install --save-dev @linagora/twake-rsbuild-config @rsbuild/core
```

## Usage

```ts
import { defineConfig, mergeRsbuildConfig } from '@rsbuild/core'
import {
  getTwakeRsbuildConfig,
  getTwakeSplitChunks
} from '@linagora/twake-rsbuild-config'

export default defineConfig(
  mergeRsbuildConfig(getTwakeRsbuildConfig(), getTwakeSplitChunks(), {
    source: { entry: { index: './src/index.tsx' } }
  })
)
```

- `getTwakeRsbuildConfig()` is the base of every Twake app, `rsbuild-config-cozy-app` included: the React plugin with its defaults.
- `getTwakeSplitChunks()` puts MUI, Emotion and the `@linagora` packages in `lib-ui.[hash].js`, and the Sentry SDK in `lib-sentry.[hash].js`. `mergeRsbuildConfig` merges it with the app's `splitChunks` field by field, so an app drops its own copies of these groups, and `cacheGroups: { mui: false }` removes one.

To upload the source maps to Sentry, use `pluginSentrySourceMaps` of [`@linagora/twake-feedback/rsbuild`](https://github.com/linagora/twake-libs/tree/main/packages/twake-feedback#readme).
