import type { Event } from '../types'

interface EventCardProps {
  event: Event
  onBook: (event: Event) => void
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

export function EventCard({ event, onBook }: EventCardProps) {
  const isSoldOut = event.seatsAvailable <= 0
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now()
  const isDisabled = isSoldOut || hasStarted

  const buttonLabel = isSoldOut
    ? 'Sold out'
    : hasStarted
      ? 'Event started'
      : 'Book'

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">{event.name}</h2>
          <span className="inline-flex shrink-0 items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            {event.category}
          </span>
        </div>

        <div className="space-y-1 text-sm text-slate-600">
          <p>{event.venue}</p>
          <p>{formatDateTime(event.dateTime)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
        <div>
          <p className="text-lg font-semibold text-slate-900">₹{event.price}</p>
          <p
            className={`text-xs font-medium ${
              isSoldOut ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {event.seatsAvailable}{' '}
            {event.seatsAvailable === 1 ? 'seat left' : 'seats left'}
          </p>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBook(event)}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            isDisabled
              ? 'cursor-not-allowed bg-slate-200 text-slate-400'
              : 'bg-indigo-600 text-white hover:bg-indigo-700'
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  )
}

export default EventCard
