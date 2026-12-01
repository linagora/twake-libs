import React, { useEffect, useState } from 'react'

import { WebSocketStatusSnackbar } from './WebSocketStatusSnackbar.js'

/** Time a socket error must last, tab visible, before it is shown. */
export const DEFAULT_ERROR_SHOW_DELAY_MS = 5_000

export interface WebSocketErrorSnackbarProps {
  error: Event | null
  onClose: () => void
  /** The app owns i18n: it turns the raw error into a message. */
  formatMessage: (error: Event) => string
  showDelayMs?: number
}

function isDocumentVisible(): boolean {
  return document.visibilityState === 'visible'
}

function useIsDocumentVisible(): boolean {
  const [isVisible, setIsVisible] = useState(isDocumentVisible)
  useEffect(() => {
    const handleVisibilityChange = (): void => setIsVisible(isDocumentVisible())
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return (): void => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])
  return isVisible
}

/**
 * Shows a socket error only when it outlasts `showDelayMs` with the tab
 * visible: a tab waking up from sleep reconnects in that time, and the
 * connection clears its error once open, so the user never sees it.
 */
export function WebSocketErrorSnackbar({
  error,
  onClose,
  formatMessage,
  showDelayMs = DEFAULT_ERROR_SHOW_DELAY_MS
}: WebSocketErrorSnackbarProps): React.JSX.Element | null {
  const isVisible = useIsDocumentVisible()
  const [isDue, setIsDue] = useState(false)
  // Each failed retry brings a new error object: the delay runs from the
  // first one, so repeated failures neither postpone nor hide the snackbar.
  const hasError = error !== null

  useEffect(() => {
    setIsDue(false)
    if (!hasError || !isVisible) return
    const timeout = setTimeout(() => setIsDue(true), showDelayMs)
    return (): void => clearTimeout(timeout)
  }, [hasError, isVisible, showDelayMs])

  if (!error || !isDue) return null
  return (
    <WebSocketStatusSnackbar
      message={formatMessage(error)}
      severity="error"
      onClose={onClose}
    />
  )
}
