import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, api } from '../api/client'
import BookModal from '../components/BookModal'
import EventCard from '../components/EventCard'
import { useToast } from '../context/ToastContext'
import type { Event } from '../types'

interface EventsResponse {
  events: Event[]
}

interface EventFilters {
  name: string
  venue: string
  category: string
  from: string
  to: string
  minPrice: string
  maxPrice: string
}

const INITIAL_FILTERS: EventFilters = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
}

const CATEGORIES = [
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
] as const

function buildSearchEndpoint(filters: EventFilters): string {
  const params = new URLSearchParams()

  if (filters.name.trim()) params.set('name', filters.name.trim())
  if (filters.venue.trim()) params.set('venue', filters.venue.trim())
  if (filters.category) params.set('category', filters.category)

  if (filters.from) {
    const fromDate = new Date(`${filters.from}T00:00:00.000`)
    if (!Number.isNaN(fromDate.getTime())) {
      params.set('from', fromDate.toISOString())
    }
  }

  if (filters.to) {
    const toDate = new Date(`${filters.to}T23:59:59.999`)
    if (!Number.isNaN(toDate.getTime())) {
      params.set('to', toDate.toISOString())
    }
  }

  if (filters.minPrice.trim() !== '') {
    params.set('minPrice', filters.minPrice.trim())
  }
  if (filters.maxPrice.trim() !== '') {
    params.set('maxPrice', filters.maxPrice.trim())
  }

  const query = params.toString()
  return query ? `/api/events/search?${query}` : '/api/events'
}

function EventCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="h-6 w-2/3 rounded bg-slate-200" />
          <div className="h-5 w-16 rounded-full bg-slate-200" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-1/2 rounded bg-slate-200" />
          <div className="h-4 w-2/5 rounded bg-slate-200" />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="space-y-1.5">
          <div className="h-5 w-16 rounded bg-slate-200" />
          <div className="h-3.5 w-20 rounded bg-slate-200" />
        </div>
        <div className="h-9 w-20 rounded-lg bg-slate-200" />
      </div>
    </div>
  )
}

export default function EventsPage() {
  const [filters, setFilters] = useState<EventFilters>(INITIAL_FILTERS)
  const [events, setEvents] = useState<Event[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [bookingError, setBookingError] = useState<string | null>(null)
  const [isBooking, setIsBooking] = useState(false)

  const { showToast } = useToast()
  const requestIdRef = useRef(0)

  const hasActiveFilters = useMemo(
    () => Object.values(filters).some((value) => value.trim() !== ''),
    [filters],
  )

  const fetchEvents = useCallback(async (activeFilters: EventFilters) => {
    const requestId = ++requestIdRef.current
    setIsLoading(true)
    setError(null)

    try {
      const endpoint = buildSearchEndpoint(activeFilters)
      const data = await api.get<EventsResponse>(endpoint)
      if (requestId === requestIdRef.current) {
        setEvents(data.events ?? [])
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        const message =
          err instanceof ApiError || err instanceof Error
            ? err.message
            : 'Failed to load events'
        setError(message)
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!hasActiveFilters) {
      void fetchEvents(filters)
      return
    }

    const timer = window.setTimeout(() => {
      void fetchEvents(filters)
    }, 300)

    return () => window.clearTimeout(timer)
  }, [filters, hasActiveFilters, fetchEvents])

  function updateFilter<K extends keyof EventFilters>(
    key: K,
    value: EventFilters[K],
  ) {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  function handleClearFilters() {
    setFilters(INITIAL_FILTERS)
  }

  function handleOpenBookModal(event: Event) {
    setSelectedEvent(event)
    setBookingError(null)
  }

  function handleCloseBookModal() {
    if (isBooking) return
    setSelectedEvent(null)
    setBookingError(null)
  }

  async function handleConfirmBooking(tickets: number) {
    if (!selectedEvent) return

    setBookingError(null)
    setIsBooking(true)

    try {
      await api.post(`/api/events/${selectedEvent.id}/book`, { tickets })
      setSelectedEvent(null)
      showToast('Booking confirmed!', 'success')
      await fetchEvents(filters)
    } catch (err) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Booking failed'
      setBookingError(message)
    } finally {
      setIsBooking(false)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Discover and book tickets for upcoming events.
          </p>
        </div>
      </div>

      <section
        aria-label="Search and filter events"
        className="mb-8 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="filter-name"
              className="block text-xs font-medium text-slate-700"
            >
              Event name
            </label>
            <input
              id="filter-name"
              type="text"
              placeholder="Search by name..."
              value={filters.name}
              onChange={(e) => updateFilter('name', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-venue"
              className="block text-xs font-medium text-slate-700"
            >
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              placeholder="Search by venue..."
              value={filters.venue}
              onChange={(e) => updateFilter('venue', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="block text-xs font-medium text-slate-700"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="block text-xs font-medium text-slate-700"
              >
                Min price (₹)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                placeholder="0"
                value={filters.minPrice}
                onChange={(e) => updateFilter('minPrice', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="filter-max-price"
                className="block text-xs font-medium text-slate-700"
              >
                Max price (₹)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                placeholder="Any"
                value={filters.maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-from"
              className="block text-xs font-medium text-slate-700"
            >
              From date
            </label>
            <input
              id="filter-from"
              type="date"
              value={filters.from}
              onChange={(e) => updateFilter('from', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="filter-to"
              className="block text-xs font-medium text-slate-700"
            >
              To date
            </label>
            <input
              id="filter-to"
              type="date"
              value={filters.to}
              onChange={(e) => updateFilter('to', e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex items-end sm:col-span-2 lg:col-span-2 lg:justify-end">
            <button
              type="button"
              onClick={handleClearFilters}
              disabled={!hasActiveFilters}
              className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              Clear filters
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchEvents(filters)}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div
          aria-label="Loading events"
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      ) : !error && events.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <p className="text-base font-medium text-slate-900">No events found</p>
          <p className="mt-1 text-sm text-slate-600">
            {hasActiveFilters
              ? 'Try adjusting or clearing your search filters.'
              : 'Check back later for upcoming events.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={handleOpenBookModal}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookModal
          event={selectedEvent}
          onConfirm={handleConfirmBooking}
          onClose={handleCloseBookModal}
          error={bookingError}
          isSubmitting={isBooking}
        />
      )}
    </main>
  )
}
