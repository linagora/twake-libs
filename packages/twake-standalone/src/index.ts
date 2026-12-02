// The font of twake-mui, declared in the page: a shadow tree cannot declare
// one. The weights of the twake-mui Storybook
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'

import { createSdk } from '@linagora/twake-sdk'

import { TwakeBarElement } from './TwakeBarElement.js'

// A page loading the script twice keeps the first definition
if (!customElements.get('twake-bar')) {
  customElements.define('twake-bar', TwakeBarElement)
}

// The API of the npm packages as it is, nothing of its own. `createSdk` gives
// the client to its caller only: a client kept on `window` would hand an
// authenticated fetch to every script of the page
Object.assign(window, { Twake: { createSdk } })
