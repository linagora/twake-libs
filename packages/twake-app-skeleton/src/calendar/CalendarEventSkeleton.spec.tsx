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

  it('shows the event it opens with, its date already written', () => {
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

  it('writes the date of the event as Calendar does', () => {
    const skeleton = renderSkeleton({
      start: new Date('2026-12-15T15:00:00Z'),
      end: new Date('2026-12-15T15:30:00Z'),
      timeZone: 'Europe/Paris'
    })

    expect(skeleton).toHaveTextContent('Tuesday, 15 December 2026')
    expect(skeleton).toHaveTextContent('16:00 - 16:30')
    expect(skeleton).toHaveTextContent('(UTC+1) Europe/Paris')
  })

  it('takes an event of an hour when it has no end', () => {
    const skeleton = renderSkeleton({
      start: new Date('2026-07-01T07:00:00Z'),
      timeZone: 'America/New_York'
    })

    expect(skeleton).toHaveTextContent('Wednesday, 1 July 2026')
    expect(skeleton).toHaveTextContent('03:00 - 04:00')
    expect(skeleton).toHaveTextContent('(UTC-4) America/New York')
  })

  it('writes both days of an event that ends on another day', () => {
    const skeleton = renderSkeleton({
      start: new Date('2026-12-15T15:00:00Z'),
      end: new Date('2026-12-16T09:00:00Z'),
      timeZone: 'Europe/Paris'
    })

    expect(skeleton).toHaveTextContent(
      'Tuesday, 15 December 2026 - Wednesday, 16 December 2026'
    )
    expect(skeleton).toHaveTextContent('16:00 - 10:00')
  })

  it.each([
    ['fr', 'Mardi 15 décembre 2026'],
    ['fr-FR', 'Mardi 15 décembre 2026'],
    ['es', 'Martes, 15 de diciembre de 2026'],
    ['de', 'Dienstag, 15. Dezember 2026'],
    ['it', 'Martedì 15 dicembre 2026'],
    ['ru', 'Вторник, 15 декабря 2026'],
    ['vi', 'Thứ ba, 15 tháng 12, 2026'],
    ['ja', 'Tuesday, 15 December 2026']
  ])('writes the day in the language %s as Calendar does', (locale, day) => {
    const skeleton = renderSkeleton({
      start: new Date('2026-12-15T15:00:00Z'),
      timeZone: 'Europe/Paris',
      locale
    })

    expect(skeleton).toHaveTextContent(day)
  })

  it('prefers the texts it is given to the ones of the start', () => {
    const skeleton = renderSkeleton({
      start: new Date('2026-12-15T15:00:00Z'),
      timeZone: 'Europe/Paris',
      date: 'Today',
      time: 'Soon',
      timezone: 'Paris'
    })

    expect(skeleton).toHaveTextContent('Today')
    expect(skeleton).toHaveTextContent('Soon')
    expect(skeleton).toHaveTextContent('Paris')
    expect(skeleton).not.toHaveTextContent('December')
    expect(skeleton).not.toHaveTextContent('16:00')
  })

  it('shows no date without the start of the event', () => {
    const skeleton = renderSkeleton()

    expect(skeleton).not.toHaveTextContent(/\d/)
  })
})
