import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { createRsbuild, type RsbuildPlugin, type Rspack } from '@rsbuild/core'
import { sentryWebpackPlugin } from '@sentry/bundler-plugins/webpack'
import type { Mock } from 'vitest'

import { pluginSentrySourceMaps } from './rsbuild.js'

vi.mock('@sentry/bundler-plugins/webpack', () => ({
  sentryWebpackPlugin: vi.fn((): Rspack.RspackPluginInstance => ({
    apply: (): void => undefined
  }))
}))

const fullEnv = {
  SENTRY_URL: 'https://sentry.example.com',
  SENTRY_ORG: 'example',
  SENTRY_PROJECT: 'mail',
  SENTRY_AUTH_TOKEN: 'token'
}

const resolve = async (
  env: Record<string, string>,
  action: 'build' | 'dev' = 'build'
): Promise<{ config: Rspack.Configuration; warn: Mock }> => {
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value)
  const warn = vi.fn()
  const spyLogger: RsbuildPlugin = {
    name: 'spy-logger',
    setup: (api): void => {
      vi.spyOn(api.logger, 'warn').mockImplementation(warn)
    }
  }
  const rsbuild = await createRsbuild({
    cwd: mkdtempSync(join(tmpdir(), 'twake-feedback-')),
    rsbuildConfig: {
      mode: 'production',
      plugins: [spyLogger, pluginSentrySourceMaps({ release: '1.2.3' })]
    }
  })
  const [config] = await rsbuild.initConfigs({ action })
  return { config, warn }
}

describe('pluginSentrySourceMaps', () => {
  beforeEach(() => {
    vi.mocked(sentryWebpackPlugin).mockClear()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('uploads hidden maps of the release, then deletes them', async () => {
    const { config, warn } = await resolve(fullEnv)

    expect(config.devtool).toBe('hidden-source-map')
    expect(sentryWebpackPlugin).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://sentry.example.com',
        org: 'example',
        project: 'mail',
        authToken: 'token',
        release: { name: '1.2.3' },
        sourcemaps: { delete: true }
      })
    )
    expect(warn).not.toHaveBeenCalled()
  })

  it('warns instead of failing the build when the upload fails', async () => {
    const { warn } = await resolve(fullEnv)
    const [options] = vi.mocked(sentryWebpackPlugin).mock.calls[0] ?? []

    options?.errorHandler?.(new Error('401 Unauthorized'))

    expect(warn).toHaveBeenCalledWith(
      'Source maps not uploaded to Sentry: 401 Unauthorized'
    )
  })

  it('makes no map and warns when a variable is missing', async () => {
    const { config, warn } = await resolve({
      ...fullEnv,
      SENTRY_AUTH_TOKEN: ''
    })

    expect(config.devtool).toBe(false)
    expect(sentryWebpackPlugin).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledWith(
      'Source maps not uploaded to Sentry: SENTRY_AUTH_TOKEN not set'
    )
  })

  it('does nothing outside a build', async () => {
    const { config, warn } = await resolve(fullEnv, 'dev')

    expect(sentryWebpackPlugin).not.toHaveBeenCalled()
    expect(config.devtool).not.toBe('hidden-source-map')
    expect(warn).not.toHaveBeenCalled()
  })
})
