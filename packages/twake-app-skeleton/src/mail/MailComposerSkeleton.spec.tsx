import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it } from 'vitest'

import { TwakeMuiThemeProvider } from '@linagora/twake-mui'

import { MailComposerSkeleton } from './MailComposerSkeleton.js'

const LABELS = { title: 'New message', subject: 'Subject', send: 'Send' }

const renderSkeleton = (isMobile = false): HTMLElement => {
  render(
    <TwakeMuiThemeProvider>
      <MailComposerSkeleton
        data-testid="mail-skeleton"
        labels={LABELS}
        to="alice@example.com"
        isMobile={isMobile}
      />
    </TwakeMuiThemeProvider>
  )
  return screen.getByTestId('mail-skeleton')
}

describe('MailComposerSkeleton', () => {
  it.each([false, true])(
    'is hidden from assistive technologies and takes no focus (mobile: %s)',
    isMobile => {
      const skeleton = renderSkeleton(isMobile)

      expect(skeleton).toHaveAttribute('aria-hidden', 'true')
      expect(
        skeleton.querySelectorAll('button, a, input, [tabindex]')
      ).toHaveLength(0)
    }
  )

  it('shows the title, the recipient, the subject and Send on desktop', () => {
    const skeleton = renderSkeleton()

    expect(skeleton).toHaveTextContent('New message')
    expect(skeleton).toHaveTextContent('alice@example.com')
    expect(skeleton).toHaveTextContent('Subject')
    expect(skeleton).toHaveTextContent('Send')
  })

  it('moves the actions to a top bar on mobile, without title nor Send', () => {
    const skeleton = renderSkeleton(true)

    expect(skeleton).toHaveTextContent('alice@example.com')
    expect(skeleton).toHaveTextContent('Subject')
    expect(skeleton).not.toHaveTextContent('New message')
    expect(skeleton).not.toHaveTextContent('Send')
  })
})
