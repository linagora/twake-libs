import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { styled } from '@linagora/twake-mui'
import { useI18n } from 'twake-i18n'

import {
  inCall,
  movedBy,
  phoneMessage,
  phonePage,
  PHONE_HELLO,
  PHONE_START,
  PHONE_TOP,
  PHONE_VERSION,
  PHONE_WINDOW_WIDTH,
  type PhonePlace
} from './phone.js'

// Never `display: none`: a frame without a box lays nothing out, and the
// call window in it could not say its height
const Frame = styled('iframe')(({ theme }) => ({
  position: 'fixed',
  zIndex: theme.zIndex.modal - 1,
  width: `min(${PHONE_WINDOW_WIDTH}px, 100vw)`,
  border: 0,
  borderRadius: 16,
  boxShadow: theme.shadows[8],
  colorScheme: 'normal',
  // As wide as the page on a small screen, like the window in Twake Phone
  [theme.breakpoints.down('sm')]: {
    width: 'calc(100vw - 16px)',
    right: '8px !important'
  }
}))

const viewport = (): { width: number; height: number } => ({
  width: window.innerWidth,
  height: window.innerHeight - PHONE_TOP
})

/**
 * The calls of Twake Phone in this app: a frame on the call page of Twake
 * Phone, which holds the line and draws the call window. The bar gives the
 * window its place, and warns before the app is left during a call, which
 * would end it. It never answers a call: that takes a click in the window.
 */
export const PhoneCalls = ({ url }: { url: string }): React.ReactNode => {
  const { t } = useI18n()
  const page = useMemo(() => phonePage(url), [url])
  const frame = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(0)
  const [place, setPlace] = useState<PhonePlace>(PHONE_START)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!page) return undefined
    const hello = (): void =>
      frame.current?.contentWindow?.postMessage(
        { type: PHONE_HELLO, v: PHONE_VERSION },
        page.origin
      )
    const onMessage = (event: MessageEvent): void => {
      if (event.source !== frame.current?.contentWindow) return
      const message = phoneMessage(event, page.origin)
      if (!message) return
      if (message.type === 'ready') hello()
      if (message.type === 'state') setBusy(inCall(message.calls))
      if (message.type === 'window') setHeight(message.height)
      if (message.type === 'move')
        setPlace(current =>
          movedBy(
            current,
            message,
            {
              width: Math.min(PHONE_WINDOW_WIDTH, window.innerWidth),
              height: frame.current?.getBoundingClientRect().height ?? 0
            },
            viewport()
          )
        )
    }
    const el = frame.current
    window.addEventListener('message', onMessage)
    el?.addEventListener('load', hello)
    return (): void => {
      window.removeEventListener('message', onMessage)
      el?.removeEventListener('load', hello)
    }
  }, [page])

  useEffect(() => {
    if (!busy) return undefined
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return (): void => window.removeEventListener('beforeunload', warn)
  }, [busy])

  if (!page) return null
  const shown = Math.min(height, Math.max(viewport().height - 8, 0))
  // The window grows after it was placed, with the keypad for one
  const { right, bottom } = movedBy(
    place,
    { dx: 0, dy: 0 },
    { width: PHONE_WINDOW_WIDTH, height: shown },
    viewport()
  )
  return createPortal(
    <Frame
      ref={frame}
      src={page.href}
      title={t('twakeBar.phoneCalls')}
      allow="microphone; autoplay"
      data-testid="twake-bar-phone"
      style={{
        right,
        bottom,
        height: shown,
        visibility: height > 0 ? 'visible' : 'hidden'
      }}
    />,
    document.body
  )
}
