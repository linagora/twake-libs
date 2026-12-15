import type { RsbuildPlugin, Rspack } from '@rsbuild/core'
// Not @sentry/webpack-plugin, which needs webpack itself as a peer
import { sentryWebpackPlugin } from '@sentry/bundler-plugins/webpack'

const SENTRY_UPLOAD_ENV = [
  'SENTRY_URL',
  'SENTRY_ORG',
  'SENTRY_PROJECT',
  'SENTRY_AUTH_TOKEN'
] as const

export interface SentrySourceMapsOptions {
  /** The `release` the app gives to `Sentry.init`: the maps only apply to it */
  release: string
}

export function pluginSentrySourceMaps({
  release
}: SentrySourceMapsOptions): RsbuildPlugin {
  return {
    name: 'twake-feedback:sentry-source-maps',
    setup(api): void {
      if (api.context.action !== 'build') return
      const { env } = process
      const missing = SENTRY_UPLOAD_ENV.filter(name => !env[name])
      if (missing.length > 0) {
        api.logger.warn(
          `Source maps not uploaded to Sentry: ${missing.join(', ')} not set`
        )
        return
      }
      // Hidden: the served bundle never names its map
      api.modifyRsbuildConfig((config, { mergeRsbuildConfig }) =>
        mergeRsbuildConfig(config, {
          output: { sourceMap: { js: 'hidden-source-map' } }
        })
      )
      api.modifyRspackConfig((_, { appendPlugins }) => {
        appendPlugins(
          sentryWebpackPlugin({
            url: env.SENTRY_URL,
            org: env.SENTRY_ORG,
            project: env.SENTRY_PROJECT,
            authToken: env.SENTRY_AUTH_TOKEN,
            telemetry: false,
            // A Sentry out of reach must not block the image: it ships without maps
            errorHandler: error => {
              api.logger.warn(
                `Source maps not uploaded to Sentry: ${error.message}`
              )
            },
            release: { name: release },
            sourcemaps: { delete: true }
          }) as Rspack.RspackPluginInstance
        )
      })
    }
  }
}
