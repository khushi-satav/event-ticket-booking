import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import BookingCard from './BookingCard'

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

type BookingStatus = 'CONFIRMED' | 'CANCELLED'

interface BookingData {
  id: string
  tickets: number
  totalPrice: number
  status: BookingStatus
  bookedAt: string
  event: {
    id: string
    name: string
    venue: string
    dateTime: string
  }
}

function createBooking(
  overrides: Partial<Omit<BookingData, 'event'>> & {
    event?: Partial<BookingData['event']>
  } = {},
): BookingData {
  const { event: eventOverrides, ...bookingOverrides } = overrides

  return {
    id: 'bkg-1',
    tickets: 2,
    totalPrice: 998,
    status: 'CONFIRMED',
    bookedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    ...bookingOverrides,
    event: {
      id: 'evt-1',
      name: 'Indie Rock Night',
      venue: 'Blue Note Hall',
      dateTime: futureDate,
      ...eventOverrides,
    },
  }
}

describe('BookingCard', () => {
  it('renders booking details, enables Cancel button, and calls onCancel with booking on click for a confirmed future event', async () => {
    const user = userEvent.setup()
    const booking = createBooking({
      status: 'CONFIRMED',
      tickets: 2,
      totalPrice: 998,
      event: { dateTime: futureDate },
    })
    const onCancel = vi.fn()

    render(<BookingCard booking={booking} onCancel={onCancel} />)

    expect(screen.getByText(/indie rock night/i)).toBeInTheDocument()
    expect(screen.getByText(/blue note hall/i)).toBeInTheDocument()
    expect(screen.getAllByText(/\b2\b/).length).toBeGreaterThan(0)
    expect(screen.getByText(/998/)).toBeInTheDocument()
    expect(screen.getByText(/confirmed/i)).toBeInTheDocument()

    const cancelButton = screen.getByRole('button', { name: /^cancel$/i })
    expect(cancelButton).toBeEnabled()

    await user.click(cancelButton)

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onCancel).toHaveBeenCalledWith(booking)
  })

  it('renders Cancelled status and does not render Cancel button for a cancelled booking', () => {
    const booking = createBooking({
      status: 'CANCELLED',
      event: { dateTime: futureDate },
    })
    const onCancel = vi.fn()

    render(<BookingCard booking={booking} onCancel={onCancel} />)

    expect(screen.getByText(/cancelled/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
  })

  it('does not render Cancel button for a confirmed booking when event dateTime is in the past', () => {
    const booking = createBooking({
      status: 'CONFIRMED',
      event: { dateTime: pastDate },
    })
    const onCancel = vi.fn()

    render(<BookingCard booking={booking} onCancel={onCancel} />)

    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
  })
})
