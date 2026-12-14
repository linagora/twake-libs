import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { createRsbuild, type RsbuildPlugin } from '@rsbuild/core'

import { pluginSentrySourceMaps } from './rsbuild.js'

const filesOf = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' }).map(file =>
    join(dir, file)
  )

describe('pluginSentrySourceMaps in a build', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('ships no map when Sentry is out of reach, and warns', async () => {
    vi.stubEnv('SENTRY_URL', 'http://127.0.0.1:9')
    vi.stubEnv('SENTRY_ORG', 'example')
    vi.stubEnv('SENTRY_PROJECT', 'mail')
    vi.stubEnv('SENTRY_AUTH_TOKEN', 'token')
    const cwd = mkdtempSync(join(tmpdir(), 'twake-feedback-build-'))
    writeFileSync(
      join(cwd, 'index.js'),
      'export const answer = () => 42\nconsole.log(answer())\n'
    )
    const warn = vi.fn()
    const spyLogger: RsbuildPlugin = {
      name: 'spy-logger',
      setup: (api): void => {
        vi.spyOn(api.logger, 'warn').mockImplementation(warn)
      }
    }
    const rsbuild = await createRsbuild({
      cwd,
      rsbuildConfig: {
        mode: 'production',
        source: { entry: { index: './index.js' } },
        plugins: [spyLogger, pluginSentrySourceMaps({ release: '1.2.3' })]
      }
    })

    await rsbuild.build()

    const files = filesOf(join(cwd, 'dist'))
    const scripts = files.filter(file => file.endsWith('.js'))
    expect(scripts.length).toBeGreaterThan(0)
    expect(files.filter(file => file.endsWith('.map'))).toEqual([])
    for (const script of scripts)
      expect(readFileSync(script, 'utf8')).not.toContain('sourceMappingURL')
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/^Source maps not uploaded to Sentry: /)
    )
  }, 60_000)
})
