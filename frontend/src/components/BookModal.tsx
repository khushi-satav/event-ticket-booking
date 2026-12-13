import { useState } from 'react'
import type { Event } from '../types'

interface BookModalProps {
  event: Event
  onConfirm: (tickets: number) => void
  onClose: () => void
}

export function BookModal({ event, onConfirm, onClose }: BookModalProps) {
  const [ticketsInput, setTicketsInput] = useState('1')

  const trimmed = ticketsInput.trim()
  const parsed = trimmed === '' ? Number.NaN : Number(trimmed)
  const isWholePositive =
    Number.isFinite(parsed) && Number.isInteger(parsed) && parsed >= 1

  let error: string | null = null
  if (!isWholePositive) {
    error = 'Enter a whole number of at least 1'
  } else if (parsed > event.seatsAvailable) {
    error = `Only ${event.seatsAvailable} ${
      event.seatsAvailable === 1 ? 'seat' : 'seats'
    } available`
  }

  const isValid = error === null
  const totalPrice = isWholePositive ? event.price * parsed : 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">{event.name}</h2>
        <p className="mt-1 text-sm text-slate-600">₹{event.price} per ticket</p>

        <div className="mt-4">
          <label
            htmlFor="ticket-count"
            className="block text-sm font-medium text-slate-700"
          >
            Tickets
          </label>
          <input
            id="ticket-count"
            type="number"
            min={1}
            value={ticketsInput}
            onChange={(e) => setTicketsInput(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
          />
          {error && (
            <p role="alert" className="mt-2 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}
        </div>

        <p className="mt-4 text-base font-semibold text-slate-900">
          Total: ₹{totalPrice}
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!isValid}
            onClick={() => {
              if (isValid) {
                onConfirm(parsed)
              }
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              !isValid
                ? 'cursor-not-allowed bg-slate-200 text-slate-400'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            Confirm booking
          </button>
        </div>
      </div>
    </div>
  )
}

export default BookModal
