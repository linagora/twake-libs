import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import {
  createRsbuild,
  mergeRsbuildConfig,
  type RsbuildConfig
} from '@rsbuild/core'
import { describe, expect, it } from 'vitest'

import { getTwakeRsbuildConfig, getTwakeSplitChunks } from './index.js'

/**
 * Builds an app whose entry imports each package, then tells which scripts
 * hold the code of each one, by name without the hash.
 */
const buildApp = async (
  config: RsbuildConfig,
  packages: string[]
): Promise<(name: string) => string[]> => {
  const cwd = mkdtempSync(join(tmpdir(), 'twake-rsbuild-config-'))
  const files: Record<string, string> = {
    'src/index.js': packages
      .map(
        (name, i) => `import * as p${i} from '${name}'\nconsole.log(p${i})\n`
      )
      .join('')
  }
  for (const name of packages) {
    files[`node_modules/${name}/package.json`] = JSON.stringify({
      name,
      type: 'module',
      main: 'index.js'
    })
    // Past the minimum size of a split chunk
    files[`node_modules/${name}/index.js`] =
      `export const code = 'CODE OF ${name} ${'x'.repeat(30_000)}'\n`
  }
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true })
    writeFileSync(join(cwd, path), content)
  }
  const rsbuild = await createRsbuild({
    cwd,
    rsbuildConfig: mergeRsbuildConfig(config, {
      mode: 'production',
      source: { entry: { index: './src/index.js' } }
    })
  })
  await rsbuild.build()
  const dir = join(cwd, 'dist/static/js')
  const scripts = readdirSync(dir)
    .filter(file => file.endsWith('.js'))
    .map(file => ({ file, content: readFileSync(join(dir, file), 'utf8') }))
  return name =>
    scripts
      .filter(({ content }) => content.includes(`CODE OF ${name} `))
      .map(({ file }) => file.replace(/\.[0-9a-f]+\.js$/, ''))
}

describe('getTwakeRsbuildConfig', () => {
  it('builds with the React plugin, which puts React in lib-react', async () => {
    const holding = await buildApp(getTwakeRsbuildConfig(), ['react', 'other'])

    expect(holding('react')).toEqual(['lib-react'])
    expect(holding('other')).toEqual(['index'])
  }, 60_000)
})

describe('getTwakeSplitChunks', () => {
  it('puts the UI libraries in lib-ui and Sentry in lib-sentry', async () => {
    const holding = await buildApp(getTwakeSplitChunks(), [
      '@mui/material',
      '@emotion/react',
      '@linagora/twake-mui',
      '@sentry/react',
      'other'
    ])

    expect(holding('@mui/material')).toEqual(['lib-ui'])
    expect(holding('@emotion/react')).toEqual(['lib-ui'])
    expect(holding('@linagora/twake-mui')).toEqual(['lib-ui'])
    expect(holding('@sentry/react')).toEqual(['lib-sentry'])
    expect(holding('other')).toEqual(['index'])
  }, 60_000)
})
