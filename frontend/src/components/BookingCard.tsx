export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export interface Booking {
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

interface BookingCardProps {
  booking: Booking
  onCancel: (booking: Booking) => void
}

function formatDateTime(dateTime: string): string {
  const date = new Date(dateTime)
  if (Number.isNaN(date.getTime())) {
    return dateTime
  }

  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const isConfirmed = booking.status === 'CONFIRMED'
  const isFutureEvent = new Date(booking.event.dateTime).getTime() > Date.now()
  const canCancel = isConfirmed && isFutureEvent

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">
            {booking.event.name}
          </h2>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
              isConfirmed
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isConfirmed ? 'Confirmed' : 'Cancelled'}
          </span>
        </div>

        <div className="space-y-1 text-sm text-slate-600">
          <p>{booking.event.venue}</p>
          <p>{formatDateTime(booking.event.dateTime)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
        <div>
          <p className="text-lg font-semibold text-slate-900">
            ₹{booking.totalPrice}
          </p>
          <p className="text-xs font-medium text-slate-600">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </p>
        </div>

        {canCancel && (
          <button
            type="button"
            onClick={() => onCancel(booking)}
            className="rounded-lg border border-rose-600 px-4 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  )
}

export default BookingCard
