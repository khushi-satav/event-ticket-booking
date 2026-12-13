import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import EventCard from './EventCard'

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

function createEvent(
  overrides: Partial<{
    id: string
    code: string
    name: string
    venue: string
    category: string
    dateTime: string
    price: number
    seatsAvailable: number
  }> = {},
) {
  return {
    id: 'evt-1',
    code: 'EVT001',
    name: 'Indie Rock Night',
    venue: 'Blue Note Hall',
    category: 'Music',
    dateTime: futureDate,
    price: 499,
    seatsAvailable: 10,
    ...overrides,
  }
}

describe('EventCard', () => {
  it('renders event details, enables Book button, and calls onBook with event on click', async () => {
    const user = userEvent.setup()
    const event = createEvent({ seatsAvailable: 10, dateTime: futureDate })
    const onBook = vi.fn()

    render(<EventCard event={event} onBook={onBook} />)

    expect(screen.getByText(/indie rock night/i)).toBeInTheDocument()
    expect(screen.getByText(/blue note hall/i)).toBeInTheDocument()
    expect(screen.getByText(/music/i)).toBeInTheDocument()
    expect(screen.getByText(/499/)).toBeInTheDocument()
    expect(screen.getAllByText(/\b10\b/).length).toBeGreaterThan(0)

    const bookButton = screen.getByRole('button', { name: /^book$/i })
    expect(bookButton).toBeEnabled()

    await user.click(bookButton)

    expect(onBook).toHaveBeenCalledTimes(1)
    expect(onBook).toHaveBeenCalledWith(event)
  })

  it('disables button with "Sold out" text and does not call onBook when seatsAvailable is 0', async () => {
    const user = userEvent.setup()
    const event = createEvent({ seatsAvailable: 0, dateTime: futureDate })
    const onBook = vi.fn()

    render(<EventCard event={event} onBook={onBook} />)

    const button = screen.getByRole('button', { name: /sold out/i })
    expect(button).toBeDisabled()

    await user.click(button)

    expect(onBook).not.toHaveBeenCalled()
  })

  it('disables button with "Event started" text and does not call onBook when dateTime is in the past', async () => {
    const user = userEvent.setup()
    const event = createEvent({ seatsAvailable: 10, dateTime: pastDate })
    const onBook = vi.fn()

    render(<EventCard event={event} onBook={onBook} />)

    const button = screen.getByRole('button', { name: /event started/i })
    expect(button).toBeDisabled()

    await user.click(button)

    expect(onBook).not.toHaveBeenCalled()
  })
})
