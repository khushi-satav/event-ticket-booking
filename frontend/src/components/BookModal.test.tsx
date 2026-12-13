import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Event } from '../types'
import BookModal from './BookModal'

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

function createEvent(overrides: Partial<Event> = {}): Event {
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

describe('BookModal', () => {
  it('renders event name, price, default ticket count of 1, and updates total price when tickets change to 3', async () => {
    const user = userEvent.setup()
    const event = createEvent({
      name: 'Indie Rock Night',
      price: 499,
      seatsAvailable: 10,
    })
    const onConfirm = vi.fn()
    const onClose = vi.fn()

    render(<BookModal event={event} onConfirm={onConfirm} onClose={onClose} />)

    expect(screen.getByText(/indie rock night/i)).toBeInTheDocument()
    expect(screen.getAllByText(/499/).length).toBeGreaterThan(0)

    const ticketInput = screen.getByLabelText(/ticket/i)
    expect(ticketInput).toHaveValue(1)

    await user.clear(ticketInput)
    await user.type(ticketInput, '3')

    expect(ticketInput).toHaveValue(3)
    expect(screen.getAllByText(/499/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/1,?497/).length).toBeGreaterThan(0)
  })

  it('disables Confirm booking button, shows an error message, and does not call onConfirm for 0, negative, or decimal tickets', async () => {
    const user = userEvent.setup()
    const event = createEvent({ seatsAvailable: 10 })
    const onConfirm = vi.fn()
    const onClose = vi.fn()

    render(<BookModal event={event} onConfirm={onConfirm} onClose={onClose} />)

    const ticketInput = screen.getByLabelText(/ticket/i)
    const confirmButton = screen.getByRole('button', {
      name: /confirm booking/i,
    })

    await user.clear(ticketInput)
    await user.type(ticketInput, '0')
    expect(confirmButton).toBeDisabled()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await user.click(confirmButton)
    expect(onConfirm).not.toHaveBeenCalled()

    fireEvent.change(ticketInput, { target: { value: '-2' } })
    expect(confirmButton).toBeDisabled()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await user.click(confirmButton)
    expect(onConfirm).not.toHaveBeenCalled()

    fireEvent.change(ticketInput, { target: { value: '1.5' } })
    expect(confirmButton).toBeDisabled()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await user.click(confirmButton)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('disables Confirm booking with error when tickets exceed seatsAvailable, and enables and calls onConfirm(2) for valid count', async () => {
    const user = userEvent.setup()
    const event = createEvent({ seatsAvailable: 5 })
    const onConfirm = vi.fn()
    const onClose = vi.fn()

    render(<BookModal event={event} onConfirm={onConfirm} onClose={onClose} />)

    const ticketInput = screen.getByLabelText(/ticket/i)
    const confirmButton = screen.getByRole('button', {
      name: /confirm booking/i,
    })

    await user.clear(ticketInput)
    await user.type(ticketInput, '6')

    expect(confirmButton).toBeDisabled()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await user.click(confirmButton)
    expect(onConfirm).not.toHaveBeenCalled()

    await user.clear(ticketInput)
    await user.type(ticketInput, '2')

    expect(confirmButton).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.click(confirmButton)

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith(2)
  })
})
