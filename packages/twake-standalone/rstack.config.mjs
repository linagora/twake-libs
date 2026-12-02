import { define } from 'rstack'

// One self-contained script: every dependency is bundled, React included.
// `umd` and not `iife`: with assets, the iife of Rslib reads `import.meta`,
// which a classic <script> cannot parse
define.lib({
  lib: [
    {
      format: 'umd',
      bundle: true,
      syntax: 'es2020'
    }
  ],
  source: {
    entry: { 'twake-standalone': './src/index.ts' },
    define: { 'process.env.NODE_ENV': JSON.stringify('production') }
  },
  output: {
    target: 'web',
    minify: true,
    autoExternal: false,
    // Fonts are fetched next to the script, wherever the host loads it from
    assetPrefix: 'auto',
    // The @font-face rules are added to the page by the script, no .css file
    injectStyles: true
  }
})
