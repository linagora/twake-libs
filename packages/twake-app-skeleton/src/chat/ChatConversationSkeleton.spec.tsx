import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it } from 'vitest'

import { TwakeMuiThemeProvider } from '@linagora/twake-mui'

import { ChatConversationSkeleton } from './index.js'

describe('ChatConversationSkeleton', () => {
  it('keeps the loading frame hidden from assistive technology and out of the tab order', () => {
    render(
      <TwakeMuiThemeProvider>
        <ChatConversationSkeleton data-testid="chat-skeleton" />
      </TwakeMuiThemeProvider>
    )

    const skeleton = screen.getByTestId('chat-skeleton')
    expect(skeleton).toHaveAttribute('aria-hidden', 'true')
    expect(
      skeleton.querySelector('button, a, input, textarea, [tabindex]')
    ).toBeNull()
  })

  it('shows the conversation name and localized composer placeholder supplied by the host', () => {
    render(
      <TwakeMuiThemeProvider>
        <ChatConversationSkeleton
          conversationName="Project chat"
          messagePlaceholder="Écrire un message"
        />
      </TwakeMuiThemeProvider>
    )

    expect(screen.getByText('Project chat')).toBeInTheDocument()
    expect(screen.getByText('Écrire un message')).toBeInTheDocument()
  })
})
