import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { TwakeMuiThemeProvider } from '@linagora/twake-mui'

import { MailComposerSkeleton } from './MailComposerSkeleton.js'

const LABELS = {
  title: 'New message',
  subject: 'Subject',
  send: 'Send',
  loading: 'Loading...'
}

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

// The texts of the skeleton that assistive technologies would read
const readTexts = (skeleton: HTMLElement): string[] => {
  const texts: string[] = []
  const walker = document.createTreeWalker(skeleton, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.trim()
    if (text && !node.parentElement?.closest('[aria-hidden="true"]')) {
      texts.push(text)
    }
  }
  return texts
}

describe('MailComposerSkeleton', () => {
  it.each([false, true])(
    'is hidden from assistive technologies and takes no focus (mobile: %s)',
    isMobile => {
      const skeleton = renderSkeleton(isMobile)

      expect(readTexts(skeleton)).toEqual([])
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
    expect(skeleton).toHaveTextContent('Loading...')
  })

  it('moves the actions to a top bar on mobile, without title nor Send', () => {
    const skeleton = renderSkeleton(true)

    expect(skeleton).toHaveTextContent('alice@example.com')
    expect(skeleton).toHaveTextContent('Subject')
    expect(skeleton).not.toHaveTextContent('New message')
    expect(skeleton).not.toHaveTextContent('Send')
  })
})

describe('MailComposerSkeleton with the email it opens', () => {
  const renderEmail = (isMobile = false): HTMLElement => {
    render(
      <TwakeMuiThemeProvider>
        <MailComposerSkeleton
          data-testid="mail-skeleton"
          labels={LABELS}
          to={['alice@example.com', 'bob@example.com']}
          subject="Weekly meeting"
          isMobile={isMobile}
        />
      </TwakeMuiThemeProvider>
    )
    return screen.getByTestId('mail-skeleton')
  }

  it('shows a chip per recipient and the subject as the title', () => {
    const skeleton = renderEmail()

    expect(skeleton).toHaveTextContent('alice@example.com')
    expect(skeleton).toHaveTextContent('bob@example.com')
    expect(screen.getAllByText('Weekly meeting')).toHaveLength(2)
    expect(skeleton).not.toHaveTextContent('New message')
    expect(skeleton).not.toHaveTextContent('Subject')
  })

  it('writes the subject in the subject line on mobile', () => {
    renderEmail(true)

    expect(screen.getAllByText('Weekly meeting')).toHaveLength(1)
  })
})

describe('MailComposerSkeleton with many recipients', () => {
  const RECIPIENTS = [
    'a@example.com',
    'b@example.com',
    'c@example.com',
    'd@example.com',
    'e@example.com'
  ]

  const renderMany = (isMobile = false): HTMLElement => {
    render(
      <TwakeMuiThemeProvider>
        <MailComposerSkeleton
          data-testid="mail-skeleton"
          labels={LABELS}
          to={RECIPIENTS}
          isMobile={isMobile}
        />
      </TwakeMuiThemeProvider>
    )
    return screen.getByTestId('mail-skeleton')
  }

  it('shows the first three recipients then the count of the others', () => {
    const skeleton = renderMany()

    expect(skeleton).toHaveTextContent('c@example.com')
    expect(skeleton).not.toHaveTextContent('d@example.com')
    expect(screen.getByText('+2')).toBeInTheDocument()
  })

  it('shows the first recipient then the count of the others on mobile', () => {
    const skeleton = renderMany(true)

    expect(skeleton).toHaveTextContent('a@example.com')
    expect(skeleton).not.toHaveTextContent('b@example.com')
    expect(screen.getByText('+4')).toBeInTheDocument()
  })

  it('shows no count when every recipient has its chip', () => {
    render(
      <TwakeMuiThemeProvider>
        <MailComposerSkeleton labels={LABELS} to={RECIPIENTS.slice(0, 3)} />
      </TwakeMuiThemeProvider>
    )

    expect(screen.queryByText(/^\+\d+$/)).toBe(null)
  })
})

describe('MailComposerSkeleton with onClose', () => {
  const renderClosable = (
    isMobile: boolean,
    onClose: () => void
  ): HTMLElement => {
    render(
      <TwakeMuiThemeProvider>
        <MailComposerSkeleton
          data-testid="mail-skeleton"
          labels={{ ...LABELS, close: 'Close' }}
          to="alice@example.com"
          isMobile={isMobile}
          onClose={onClose}
        />
      </TwakeMuiThemeProvider>
    )
    return screen.getByTestId('mail-skeleton')
  }

  it.each([false, true])(
    'closes with its close button (mobile: %s)',
    isMobile => {
      const onClose = vi.fn()
      renderClosable(isMobile, onClose)

      fireEvent.click(screen.getByRole('button', { name: 'Close' }))

      expect(onClose).toHaveBeenCalledTimes(1)
    }
  )

  it.each([false, true])(
    'leaves the icon of its close button room to show (mobile: %s)',
    isMobile => {
      renderClosable(isMobile, vi.fn())

      const close = screen.getByRole('button', { name: 'Close' })
      expect(getComputedStyle(close).padding).toBe('0px')
    }
  )

  it.each([false, true])(
    'gives assistive technologies nothing but the close button (mobile: %s)',
    isMobile => {
      const skeleton = renderClosable(isMobile, vi.fn())

      expect(readTexts(skeleton)).toEqual([])
      expect(screen.getAllByRole('button')).toHaveLength(1)
    }
  )
})
