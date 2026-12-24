import React from 'react'

import { Skeleton, styled, useBreakpoints } from '@linagora/twake-mui'

import { AppsMenu, FallbackAppsMenu, type BarFallbackApp } from './AppsMenu.js'
import { BarLeft, type BarApp } from './BarLeft.js'
import { HelpLink, HelpMenu, type TwakeBarHelpItem } from './HelpLink.js'
import { PhoneCalls } from './PhoneCalls.js'
import { useSdkStatus } from './SdkProvider.js'
import { FallbackUserMenu, UserMenu, type BarFallbackUser } from './UserMenu.js'
import { useBarLocales } from './useBarLocales.js'

export const TWAKE_BAR_HEIGHT = '3rem'

export interface TwakeBarSlots {
  /** Replaces the home button and the app title */
  left?: React.ReactNode
  center?: React.ReactNode
  /** Fills the space between the title and the menus */
  search?: React.ReactNode
  /** Rendered before the menus */
  right?: React.ReactNode
}

/**
 * What the bar shows off the platform (no client, or a `public` one): the
 * platform data replaces it once the client is ready
 */
export interface TwakeBarFallback {
  helpLink?: string
  apps?: BarFallbackApp[]
  user?: BarFallbackUser
  /**
   * The account menu of the host, in place of the one of the bar; `false`
   * shows none, `null` or `undefined` the one of the bar
   */
  userMenu?: React.ReactNode
}

export interface TwakeBarProps {
  app: BarApp
  /** Called by the log out item: the host owns the logout */
  onLogOut: () => void
  slots?: TwakeBarSlots
  showEmailDomainChip?: boolean
  fallback?: TwakeBarFallback
  /**
   * The help of the host (its support, a bug report): with the help page
   * of the platform behind one "?", a menu when there are several entries
   */
  helpItems?: TwakeBarHelpItem[]
  /**
   * The Twake Phone of the deployment (`https://phone.example.org`): the
   * person's calls ring and go on in this app, in a window over the page.
   * Without it the bar has no calls
   */
  phone?: { url: string }
}

const Root = styled('header')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  boxSizing: 'border-box',
  width: '100%',
  height: TWAKE_BAR_HEIGHT,
  padding: '0 1.25rem 0 1rem',
  backgroundColor: theme.vars.palette.background.paper,
  color: theme.vars.palette.text.primary,
  boxShadow: `inset 0 -1px 0 ${theme.vars.palette.divider}`,
  [theme.breakpoints.down('md')]: {
    padding: '0 1rem 0 0'
  }
}))

const Grow = styled('div')({ flexGrow: 1 })

// cozy-bar metrics: 8px padded icon buttons, the avatar 8px after them
const Right = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  color: theme.vars.palette.text.secondary,
  '& .MuiIconButton-root': { padding: 8, color: 'inherit' },
  '& nav:last-child .MuiIconButton-root': { padding: 0, marginLeft: 8 }
}))

/**
 * The top bar of the platform: home button, app title, help, apps menu and
 * user menu. Logged out when the client is `public`, with an avatar skeleton
 * while it is `waiting`.
 */
export const TwakeBar = ({
  app,
  onLogOut,
  slots = {},
  showEmailDomainChip,
  fallback,
  helpItems,
  phone
}: TwakeBarProps): React.ReactElement => {
  useBarLocales()
  const status = useSdkStatus()
  const { isMobile } = useBreakpoints()

  return (
    <Root role="banner" data-testid="twake-bar" data-status={status}>
      {slots.left ?? <BarLeft app={app} />}
      {slots.center}
      <Grow>{slots.search}</Grow>
      {slots.right}
      {status === 'waiting' && (
        <Skeleton
          variant="circular"
          width={isMobile ? 24 : 32}
          height={isMobile ? 24 : 32}
          data-testid="twake-bar-avatar-skeleton"
        />
      )}
      {status === 'ready' && (
        <Right>
          <HelpLink items={helpItems} />
          <AppsMenu />
          <UserMenu
            onLogOut={onLogOut}
            showEmailDomainChip={showEmailDomainChip}
          />
          {phone && <PhoneCalls url={phone.url} />}
        </Right>
      )}
      {status === 'public' && fallback && (
        <Right>
          <HelpMenu helpLink={fallback.helpLink || null} items={helpItems} />
          {fallback.apps && fallback.apps.length > 0 && (
            <FallbackAppsMenu apps={fallback.apps} />
          )}
          {fallback.userMenu === undefined || fallback.userMenu === null ? (
            <FallbackUserMenu user={fallback.user} onLogOut={onLogOut} />
          ) : (
            fallback.userMenu !== false && <nav>{fallback.userMenu}</nav>
          )}
        </Right>
      )}
    </Root>
  )
}
