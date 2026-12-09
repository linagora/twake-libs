import React, { useEffect, useState } from 'react'

import { Comment, Icon } from '@linagora/twake-icons'
import { IconButton, Tooltip } from '@linagora/twake-mui'
import { useI18n } from 'twake-i18n'

import { getFeedbackLabels } from './locales.js'

export interface FeedbackBarButtonProps {
  /**
   * Plugs the feedback form on the button: called with the button element,
   * returns the function detaching it. Memoize it (`useCallback`) on what it
   * depends on, such as the language: a new function detaches the previous
   * one, which removes the form if it is open.
   */
  attach: (el: HTMLElement) => () => void
}

/**
 * Icon button opening the feedback form, for a slot of a top bar
 * (`slots.right` of TwakeBar). It takes the colour of the bar.
 */
export const FeedbackBarButton = ({
  attach
}: FeedbackBarButtonProps): React.ReactElement => {
  const { lang } = useI18n()
  const { triggerLabel, triggerAriaLabel } = getFeedbackLabels(lang)

  // State rather than a ref: the effect must run once the element is mounted
  const [button, setButton] = useState<HTMLButtonElement | null>(null)

  useEffect(() => {
    return button ? attach(button) : undefined
  }, [button, attach])

  return (
    <Tooltip title={triggerAriaLabel}>
      <IconButton
        ref={setButton}
        aria-label={triggerLabel}
        data-testid="twake-feedback-button"
      >
        <Icon icon={Comment} />
      </IconButton>
    </Tooltip>
  )
}
