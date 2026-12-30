import type { RsbuildConfig } from '@rsbuild/core'
import { pluginReact } from '@rsbuild/plugin-react'

/** What every Twake app builds with, rsbuild-config-cozy-app included. */
export function getTwakeRsbuildConfig(): RsbuildConfig {
  return {
    plugins: [pluginReact()]
  }
}

/**
 * Puts the UI libraries (MUI, Emotion, the `@linagora` packages) in
 * `lib-ui.[hash].js` and the Sentry SDK in `lib-sentry.[hash].js`, two chunks
 * that stay cached from one release of the app to the next.
 */
export function getTwakeSplitChunks(): RsbuildConfig {
  return {
    splitChunks: {
      preset: 'default',
      cacheGroups: {
        mui: {
          test: /node_modules[\\/](@mui|@emotion|@linagora)[\\/]/,
          name: 'lib-ui',
          chunks: 'all',
          priority: 20
        },
        sentry: {
          test: /node_modules[\\/]@sentry[\\/]/,
          name: 'lib-sentry',
          chunks: 'all',
          priority: 20
        }
      }
    }
  }
}
