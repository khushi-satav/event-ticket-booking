import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, api } from '../api/client'
import BookingCard from '../components/BookingCard'
import type { Booking } from '../components/BookingCard'
import Spinner from '../components/Spinner'
import { useToast } from '../context/ToastContext'

interface BookingsResponse {
  bookings: Booking[]
}

function sortBookingsLatestFirst(bookings: Booking[]): Booking[] {
  return [...bookings].sort(
    (a, b) => new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime(),
  )
}

function BookingCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="h-6 w-2/3 rounded bg-slate-200" />
          <div className="h-5 w-20 rounded-full bg-slate-200" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-1/2 rounded bg-slate-200" />
          <div className="h-4 w-2/5 rounded bg-slate-200" />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="space-y-1.5">
          <div className="h-5 w-16 rounded bg-slate-200" />
          <div className="h-3.5 w-16 rounded bg-slate-200" />
        </div>
        <div className="h-9 w-20 rounded-lg bg-slate-200" />
      </div>
    </div>
  )
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const { showToast } = useToast()

  const fetchBookings = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const data = await api.get<BookingsResponse>('/api/bookings/me')
      setBookings(sortBookingsLatestFirst(data.bookings ?? []))
    } catch (err) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Failed to load bookings'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchBookings()
  }, [fetchBookings])

  function handleOpenCancelConfirm(booking: Booking) {
    setBookingToCancel(booking)
    setCancelError(null)
  }

  function handleCloseCancelConfirm() {
    if (isCancelling) return
    setBookingToCancel(null)
    setCancelError(null)
  }

  async function handleConfirmCancel() {
    if (!bookingToCancel) return

    setCancelError(null)
    setIsCancelling(true)

    try {
      await api.post(`/api/bookings/${bookingToCancel.id}/cancel`)
      setBookingToCancel(null)
      showToast('Booking cancelled', 'success')
      await fetchBookings()
    } catch (err) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Failed to cancel booking'
      setCancelError(message)
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          View your ticket reservations and manage cancellations.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchBookings()}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div
          aria-label="Loading bookings"
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 3 }).map((_, index) => (
            <BookingCardSkeleton key={index} />
          ))}
        </div>
      ) : !error && bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <p className="text-base font-medium text-slate-900">
            No bookings yet
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Explore upcoming events to book your first tickets.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Browse events
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancel={handleOpenCancelConfirm}
            />
          ))}
        </div>
      )}

      {bookingToCancel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2
              id="cancel-dialog-title"
              className="text-lg font-semibold text-slate-900"
            >
              Cancel booking?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to cancel your booking for{' '}
              <span className="font-medium text-slate-900">
                {bookingToCancel.event?.name ?? 'this event'}
              </span>{' '}
              ({bookingToCancel.tickets}{' '}
              {bookingToCancel.tickets === 1 ? 'ticket' : 'tickets'})?
            </p>

            {cancelError && (
              <p role="alert" className="mt-3 text-sm font-medium text-rose-600">
                {cancelError}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseCancelConfirm}
                disabled={isCancelling}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Keep booking
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmCancel()}
                disabled={isCancelling}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {isCancelling && (
                  <Spinner
                    size="sm"
                    className="border-white border-t-transparent"
                  />
                )}
                {isCancelling ? 'Cancelling...' : 'Confirm cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
