import createCache, { type EmotionCache } from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import React from 'react'
import { createRoot, type Root } from 'react-dom/client'

import {
  SdkProvider,
  TwakeBar,
  TWAKE_BAR_HEIGHT,
  type TwakeBarFallback,
  type TwakeBarHelpItem
} from '@linagora/twake-bar'
import { theme, ThemeProvider } from '@linagora/twake-mui'
import type { Sdk } from '@linagora/twake-sdk'
import { I18n } from 'twake-i18n'

// A shadow tree does not get the styles of the page. twake-mui is made for a
// border-box page (its CssBaseline), and twake-icons adds its rules to the
// <head> of the page: they are copied here, the package does not export them
const STYLES = `
  :host { display: block; height: ${TWAKE_BAR_HEIGHT}; }
  .root { box-sizing: border-box; font-family: ${theme.typography.fontFamily}; }
  .root *, .root *::before, .root *::after { box-sizing: inherit; }
  @keyframes twake-icon-spin {
    from { transform: rotate(0deg) translateZ(0); }
    to { transform: rotate(360deg) translateZ(0); }
  }
  .twake-icon { fill: currentColor; transform: translateZ(0); }
  .twake-icon--preserveColor { fill: inherit; }
  .twake-icon--spin { animation: twake-icon-spin 1s linear infinite; }
`

// What MUI renders in a portal, in `document.body` by default: out of the
// shadow tree, so out of its styles
const PORTALED = ['MuiModal', 'MuiPopover', 'MuiPopper'] as const

const themeWithPortalsIn = (container: HTMLElement): typeof theme => ({
  ...theme,
  components: {
    ...theme.components,
    ...Object.fromEntries(
      PORTALED.map(name => [
        name,
        {
          ...theme.components?.[name],
          defaultProps: {
            ...theme.components?.[name]?.defaultProps,
            container
          }
        }
      ])
    )
  }
})

const noDict = (): Record<string, unknown> => ({})

/**
 * `<twake-bar>`: the bar of `@linagora/twake-bar` for hosts without React.
 * Attributes describe the app, the `sdk` property is the client made by
 * `Twake.createSdk` (none: the bar is off the platform), and the host listens
 * to `logout` to end its SSO session.
 */
export class TwakeBarElement extends HTMLElement {
  static observedAttributes = [
    'app-slug',
    'app-name',
    'app-icon',
    'app-text-icon',
    'locale',
    'theme'
  ]

  private readonly wrapper = document.createElement('div')
  private readonly mount = document.createElement('div')
  private readonly portals = document.createElement('div')
  private cache: EmotionCache | null = null
  private readonly theme: typeof theme
  private root: Root | null = null
  #sdk: Sdk | null = null
  private currentFallback: TwakeBarFallback | undefined
  private currentHelpItems: TwakeBarHelpItem[] | undefined

  constructor() {
    super()
    const shadow = this.attachShadow({ mode: 'open' })
    const style = document.createElement('style')
    style.textContent = STYLES
    this.wrapper.className = 'root'
    this.wrapper.append(this.mount, this.portals)
    shadow.append(style, this.wrapper)
    this.theme = themeWithPortalsIn(this.portals)
  }

  // Write only, in a private field: the element is in the page, and a script
  // reading the client back would get an authenticated fetch
  set sdk(sdk: Sdk | null) {
    this.#sdk = sdk
    this.update()
  }

  /** What the bar shows off the platform: `helpLink`, `apps`, `user` */
  get fallback(): TwakeBarFallback | undefined {
    return this.currentFallback
  }
  set fallback(fallback: TwakeBarFallback | undefined) {
    this.currentFallback = fallback
    this.update()
  }

  get helpItems(): TwakeBarHelpItem[] | undefined {
    return this.currentHelpItems
  }
  set helpItems(helpItems: TwakeBarHelpItem[] | undefined) {
    this.currentHelpItems = helpItems
    this.update()
  }

  connectedCallback(): void {
    // A cache for each time in the page: emotion adds its rules to the sheet
    // of its <style>, and a <style> taken out of the page loses that sheet
    this.cache = createCache({
      key: 'twake-bar',
      container: this.shadowRoot ?? undefined
    })
    this.root = createRoot(this.mount)
    this.update()
  }

  disconnectedCallback(): void {
    this.root?.unmount()
    this.root = null
    this.cache?.sheet.flush()
    this.cache = null
  }

  attributeChangedCallback(): void {
    this.update()
  }

  private readonly handleLogOut = (): void => {
    this.dispatchEvent(new Event('logout'))
  }

  private update(): void {
    if (!this.root || !this.cache) return
    const themeAttribute = this.getAttribute('theme')
    // Without a theme, the one of the device
    const mode =
      themeAttribute === 'light' || themeAttribute === 'dark'
        ? themeAttribute
        : 'system'
    const bar = (
      <TwakeBar
        app={{
          slug: this.getAttribute('app-slug') ?? '',
          name: this.getAttribute('app-name') ?? '',
          icon: this.getAttribute('app-icon') ?? '',
          textIcon: this.getAttribute('app-text-icon') ?? undefined
        }}
        onLogOut={this.handleLogOut}
        fallback={this.currentFallback}
        helpItems={this.currentHelpItems}
        slots={{
          // The children of the element with a `slot` attribute
          left: this.querySelector(':scope > [slot="left"]') ? (
            <slot name="left" />
          ) : undefined,
          center: <slot name="center" />,
          search: <slot name="search" />,
          right: <slot name="right" />
        }}
      />
    )
    this.root.render(
      <CacheProvider value={this.cache}>
        {/* The color scheme goes on the wrapper and nowhere in the storage:
            the default, <html> and localStorage, belong to the host. `key`:
            MUI reads `defaultMode` once */}
        <ThemeProvider
          key={mode}
          theme={this.theme}
          defaultMode={mode}
          colorSchemeNode={this.wrapper}
          storageManager={null}
        >
          <I18n lang={this.getAttribute('locale') ?? 'en'} dictRequire={noDict}>
            {this.#sdk ? (
              <SdkProvider client={this.#sdk}>{bar}</SdkProvider>
            ) : (
              bar
            )}
          </I18n>
        </ThemeProvider>
      </CacheProvider>
    )
  }
}
