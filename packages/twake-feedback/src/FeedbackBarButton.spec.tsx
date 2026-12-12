import { fireEvent, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import {
  FeedbackBarButton,
  type FeedbackBarButtonProps
} from './FeedbackBarButton.js'
import { getFeedbackLabels } from './locales.js'
import { renderWithProviders } from './testUtils.js'

const getButton = (): HTMLElement => screen.getByTestId('twake-feedback-button')

/** An `attach` like Sentry's: a bubbling click listener on the element */
const makeAttach = (): {
  attach: FeedbackBarButtonProps['attach']
  opened: ReturnType<typeof vi.fn>
  detach: ReturnType<typeof vi.fn>
} => {
  const opened = vi.fn()
  const detach = vi.fn()
  const attach = vi.fn((el: HTMLElement) => {
    el.addEventListener('click', opened)
    return (): void => {
      detach()
      el.removeEventListener('click', opened)
    }
  })
  return { attach, opened, detach }
}

describe('FeedbackBarButton', () => {
  it('is a button named after the trigger label, opening the form on click', () => {
    const { attach, opened } = makeAttach()
    renderWithProviders(<FeedbackBarButton attach={attach} />)

    expect(
      screen.getByRole('button', {
        name: getFeedbackLabels('en').triggerLabel
      })
    ).toBe(getButton())
    expect(attach).toHaveBeenCalledTimes(1)
    expect(attach).toHaveBeenCalledWith(getButton())

    fireEvent.click(getButton())

    expect(opened).toHaveBeenCalledTimes(1)
  })

  it('is named in the language of the app', () => {
    renderWithProviders(
      <FeedbackBarButton attach={makeAttach().attach} />,
      'fr'
    )

    expect(getFeedbackLabels('fr').triggerLabel).not.toBe(
      getFeedbackLabels('en').triggerLabel
    )
    expect(
      screen.getByRole('button', {
        name: getFeedbackLabels('fr').triggerLabel
      })
    ).toBe(getButton())
  })

  it('draws an icon, no text', () => {
    renderWithProviders(<FeedbackBarButton attach={makeAttach().attach} />)

    expect(getButton().querySelector('svg')).not.toBeNull()
    expect(getButton()).toHaveTextContent('')
  })

  it('describes itself in a tooltip on hover', async () => {
    renderWithProviders(<FeedbackBarButton attach={makeAttach().attach} />)

    fireEvent.mouseOver(getButton())

    expect(
      await screen.findByRole('tooltip', {
        name: getFeedbackLabels('en').triggerAriaLabel
      })
    ).toBeInTheDocument()
  })

  it('describes itself in a tooltip on keyboard focus', async () => {
    renderWithProviders(<FeedbackBarButton attach={makeAttach().attach} />)

    await userEvent.tab()

    expect(
      await screen.findByRole('tooltip', {
        name: getFeedbackLabels('en').triggerAriaLabel
      })
    ).toBeInTheDocument()
  })

  it('detaches the form on unmount', () => {
    const fake = makeAttach()
    const { unmount } = renderWithProviders(
      <FeedbackBarButton attach={fake.attach} />
    )

    expect(fake.detach).not.toHaveBeenCalled()
    unmount()

    expect(fake.detach).toHaveBeenCalledTimes(1)
  })

  it('detaches the old form before attaching the new one when attach changes', () => {
    const order: string[] = []
    const make = (name: string): FeedbackBarButtonProps['attach'] =>
      vi.fn(() => {
        order.push(`attach ${name}`)
        return (): void => {
          order.push(`detach ${name}`)
        }
      })
    const first = make('a')
    const second = make('b')
    const { rerender } = renderWithProviders(
      <FeedbackBarButton attach={first} />
    )

    rerender(<FeedbackBarButton attach={second} />)

    expect(order).toEqual(['attach a', 'detach a', 'attach b'])
  })

  it('does not re-attach when it renders again with the same attach', () => {
    const { attach, detach } = makeAttach()
    const { rerender } = renderWithProviders(
      <FeedbackBarButton attach={attach} />
    )

    rerender(<FeedbackBarButton attach={attach} />)

    expect(attach).toHaveBeenCalledTimes(1)
    expect(detach).not.toHaveBeenCalled()
  })

  describe('does not float', () => {
    it('is not positioned out of the bar, and writes no style element', () => {
      renderWithProviders(<FeedbackBarButton attach={makeAttach().attach} />)

      expect(window.getComputedStyle(getButton()).position).not.toBe('fixed')
      expect(document.getElementById('twake-feedback-position')).toBeNull()
    })

    it('cannot be dragged: no position is kept', () => {
      renderWithProviders(<FeedbackBarButton attach={makeAttach().attach} />)
      getButton().getBoundingClientRect = (): DOMRect =>
        ({
          left: 100,
          top: 10,
          right: 140,
          bottom: 50,
          width: 40,
          height: 40
        }) as DOMRect

      fireEvent.pointerDown(getButton(), {
        pointerId: 1,
        clientX: 110,
        clientY: 20
      })
      fireEvent.pointerMove(getButton(), {
        pointerId: 1,
        clientX: 600,
        clientY: 400
      })
      fireEvent.pointerUp(getButton(), {
        pointerId: 1,
        clientX: 600,
        clientY: 400
      })

      expect(window.localStorage.length).toBe(0)
      expect(getButton().style.left).toBe('')
      expect(getButton().style.top).toBe('')
    })

    it('has no context menu', () => {
      renderWithProviders(<FeedbackBarButton attach={makeAttach().attach} />)

      fireEvent.contextMenu(getButton())
      fireEvent.keyDown(getButton(), { key: 'F10', shiftKey: true })

      expect(screen.queryByRole('menu')).toBeNull()
    })
  })
})
