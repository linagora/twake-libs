import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it } from 'vitest'

import { TwakeMuiThemeProvider } from '@linagora/twake-mui'

import {
  CalendarEventSkeleton,
  type CalendarEventSkeletonProps
} from './CalendarEventSkeleton.js'

const LABELS = {
  heading: 'Create',
  title: 'Add title',
  repeat: "Doesn't repeat",
  participants: 'Add participants',
  videoConference: 'Add Visio conference',
  description: 'Add description',
  attachment: 'Add Drive attachment',
  location: 'Add location',
  calendar: 'Calendar',
  moreOptions: 'More options',
  save: 'Save'
}

const renderSkeleton = (
  props: Omit<CalendarEventSkeletonProps, 'labels'> = {}
): HTMLElement => {
  render(
    <TwakeMuiThemeProvider>
      <CalendarEventSkeleton
        data-testid="calendar-skeleton"
        labels={LABELS}
        {...props}
      />
    </TwakeMuiThemeProvider>
  )
  return screen.getByTestId('calendar-skeleton')
}

describe('CalendarEventSkeleton', () => {
  it.each([false, true])(
    'is hidden from assistive technologies and takes no focus (mobile: %s)',
    isMobile => {
      const skeleton = renderSkeleton({ isMobile })

      expect(skeleton).toHaveAttribute('aria-hidden', 'true')
      expect(
        skeleton.querySelectorAll('button, a, input, [tabindex]')
      ).toHaveLength(0)
    }
  )

  it.each(Object.values(LABELS))('shows the text "%s"', label => {
    renderSkeleton()

    expect(screen.getByText(label)).toBeInTheDocument()
  })

  it('shows the event it opens with', () => {
    const skeleton = renderSkeleton({
      title: 'Weekly meeting',
      date: 'Wednesday, 9 December 2026',
      time: '08:30 - 09:00',
      timezone: '(UTC+1) Europe/Paris'
    })

    expect(skeleton).toHaveTextContent('Weekly meeting')
    expect(skeleton).not.toHaveTextContent('Add title')
    expect(skeleton).toHaveTextContent('Wednesday, 9 December 2026')
    expect(skeleton).toHaveTextContent('08:30 - 09:00')
    expect(skeleton).toHaveTextContent('(UTC+1) Europe/Paris')
  })
})
