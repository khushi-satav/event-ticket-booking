import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, api } from '../api/client'
import Spinner from '../components/Spinner'
import { useToast } from '../context/ToastContext'
import type { Event } from '../types'

interface EventsResponse {
  events: Event[]
}

interface EventFormState {
  code: string
  name: string
  venue: string
  category: string
  dateTime: string
  price: string
  seatsAvailable: string
}

const DEFAULT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre']

const EMPTY_FORM: EventFormState = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  price: '',
  seatsAvailable: '',
}

function toDateTimeLocalValue(isoString: string): string {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`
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

function validateEventForm(form: EventFormState): string | null {
  if (!form.code.trim()) return 'Event code is required'
  if (!form.name.trim()) return 'Event name is required'
  if (!form.venue.trim()) return 'Venue is required'
  if (!form.category.trim()) return 'Category is required'

  if (!form.dateTime.trim()) return 'Date and time are required'
  const parsedDate = new Date(form.dateTime)
  if (Number.isNaN(parsedDate.getTime())) return 'Enter a valid date and time'

  if (form.price.trim() === '') return 'Price is required'
  const price = Number(form.price)
  if (!Number.isFinite(price) || price < 0) {
    return 'Price must be a number of at least 0'
  }

  if (form.seatsAvailable.trim() === '') return 'Seats available is required'
  const seats = Number(form.seatsAvailable)
  if (!Number.isFinite(seats) || !Number.isInteger(seats) || seats < 0) {
    return 'Seats available must be a whole number of at least 0'
  }

  return null
}

export default function AdminPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<Event | null>(null)
  const [formState, setFormState] = useState<EventFormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [deletingEvent, setDeletingEvent] = useState<Event | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [addSeatsEvent, setAddSeatsEvent] = useState<Event | null>(null)
  const [seatsInput, setSeatsInput] = useState('10')
  const [addSeatsError, setAddSeatsError] = useState<string | null>(null)
  const [isAddingSeats, setIsAddingSeats] = useState(false)

  const { showToast } = useToast()

  const fetchEvents = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await api.get<EventsResponse>('/api/events')
      setEvents(data.events ?? [])
    } catch (err) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Failed to load events'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchEvents()
  }, [fetchEvents])

  function openAddModal() {
    setEditingEvent(null)
    setFormState(EMPTY_FORM)
    setFormError(null)
    setIsFormOpen(true)
  }

  function openEditModal(event: Event) {
    setEditingEvent(event)
    setFormState({
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDateTimeLocalValue(event.dateTime),
      price: String(event.price),
      seatsAvailable: String(event.seatsAvailable),
    })
    setFormError(null)
    setIsFormOpen(true)
  }

  function closeFormModal() {
    if (isSaving) return
    setIsFormOpen(false)
    setEditingEvent(null)
    setFormError(null)
  }

  async function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const validationError = validateEventForm(formState)
    if (validationError) {
      setFormError(validationError)
      return
    }

    const payload = {
      code: formState.code.trim(),
      name: formState.name.trim(),
      venue: formState.venue.trim(),
      category: formState.category.trim(),
      dateTime: new Date(formState.dateTime).toISOString(),
      price: Number(formState.price),
      seatsAvailable: Number(formState.seatsAvailable),
    }

    setFormError(null)
    setIsSaving(true)

    try {
      if (editingEvent) {
        await api.put(`/api/events/${editingEvent.id}`, payload)
        showToast('Event updated', 'success')
      } else {
        await api.post('/api/events', payload)
        showToast('Event created', 'success')
      }
      setIsFormOpen(false)
      setEditingEvent(null)
      await fetchEvents()
    } catch (err) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Failed to save event'
      setFormError(message)
    } finally {
      setIsSaving(false)
    }
  }

  function openDeleteModal(event: Event) {
    setDeletingEvent(event)
    setDeleteError(null)
  }

  function closeDeleteModal() {
    if (isDeleting) return
    setDeletingEvent(null)
    setDeleteError(null)
  }

  async function handleConfirmDelete() {
    if (!deletingEvent) return

    setDeleteError(null)
    setIsDeleting(true)

    try {
      await api.delete(`/api/events/${deletingEvent.id}`)
      setDeletingEvent(null)
      showToast('Event deleted', 'success')
      await fetchEvents()
    } catch (err) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Failed to delete event'
      setDeleteError(message)
    } finally {
      setIsDeleting(false)
    }
  }

  function openAddSeatsModal(event: Event) {
    setAddSeatsEvent(event)
    setSeatsInput('10')
    setAddSeatsError(null)
  }

  function closeAddSeatsModal() {
    if (isAddingSeats) return
    setAddSeatsEvent(null)
    setAddSeatsError(null)
  }

  async function handleAddSeatsSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!addSeatsEvent) return

    const trimmed = seatsInput.trim()
    const parsed = trimmed === '' ? Number.NaN : Number(trimmed)
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1) {
      setAddSeatsError('Seats must be a whole number of at least 1')
      return
    }

    setAddSeatsError(null)
    setIsAddingSeats(true)

    try {
      await api.post(`/api/events/${addSeatsEvent.id}/add-seats`, {
        seats: parsed,
      })
      setAddSeatsEvent(null)
      showToast('Seats added', 'success')
      await fetchEvents()
    } catch (err) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Failed to add seats'
      setAddSeatsError(message)
    } finally {
      setIsAddingSeats(false)
    }
  }

  const categoryOptions = DEFAULT_CATEGORIES.includes(
    formState.category.toLowerCase(),
  )
    ? DEFAULT_CATEGORIES
    : [...DEFAULT_CATEGORIES, formState.category]

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Manage Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, delete events, or add extra seats.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
        >
          Add event
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchEvents()}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-12 shadow-sm">
          <Spinner size="lg" label="Loading events" />
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <p className="text-base font-medium text-slate-900">No events found</p>
          <p className="mt-1 text-sm text-slate-600">
            Get started by adding your first event.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Code</th>
                <th className="whitespace-nowrap px-4 py-3">Name</th>
                <th className="whitespace-nowrap px-4 py-3">Venue</th>
                <th className="whitespace-nowrap px-4 py-3">Category</th>
                <th className="whitespace-nowrap px-4 py-3">Date</th>
                <th className="whitespace-nowrap px-4 py-3">Price</th>
                <th className="whitespace-nowrap px-4 py-3">Seats</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-slate-700">
                    {event.code}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                    {event.name}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {event.venue}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                      {event.category}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {formatDateTime(event.dateTime)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                    ₹{event.price}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                    {event.seatsAvailable}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(event)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openAddSeatsModal(event)}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        Add seats
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(event)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isFormOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <h2
              id="event-form-title"
              className="text-lg font-semibold text-slate-900"
            >
              {editingEvent ? 'Edit event' : 'Add event'}
            </h2>

            <form
              onSubmit={(e) => void handleFormSubmit(e)}
              noValidate
              className="mt-4 space-y-4"
            >
              {formError && (
                <p role="alert" className="text-sm font-medium text-rose-600">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="event-code"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Code
                  </label>
                  <input
                    id="event-code"
                    type="text"
                    value={formState.code}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, code: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="event-category"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Category
                  </label>
                  <select
                    id="event-category"
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="event-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Name
                </label>
                <input
                  id="event-name"
                  type="text"
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="event-venue"
                  className="block text-sm font-medium text-slate-700"
                >
                  Venue
                </label>
                <input
                  id="event-venue"
                  type="text"
                  value={formState.venue}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, venue: e.target.value }))
                  }
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="event-datetime"
                  className="block text-sm font-medium text-slate-700"
                >
                  Date &amp; time
                </label>
                <input
                  id="event-datetime"
                  type="datetime-local"
                  value={formState.dateTime}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      dateTime: e.target.value,
                    }))
                  }
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="event-price"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Price (₹)
                  </label>
                  <input
                    id="event-price"
                    type="number"
                    min={0}
                    step="any"
                    value={formState.price}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        price: e.target.value,
                      }))
                    }
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="event-seats"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Seats available
                  </label>
                  <input
                    id="event-seats"
                    type="number"
                    min={0}
                    step={1}
                    value={formState.seatsAvailable}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        seatsAvailable: e.target.value,
                      }))
                    }
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={isSaving}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isSaving && (
                    <Spinner
                      size="sm"
                      className="border-white border-t-transparent"
                    />
                  )}
                  {isSaving
                    ? 'Saving...'
                    : editingEvent
                      ? 'Save changes'
                      : 'Create event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2
              id="delete-dialog-title"
              className="text-lg font-semibold text-slate-900"
            >
              Delete event?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-medium text-slate-900">
                {deletingEvent.name}
              </span>{' '}
              ({deletingEvent.code})? This action cannot be undone.
            </p>

            {deleteError && (
              <p role="alert" className="mt-3 text-sm font-medium text-rose-600">
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={isDeleting}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {isDeleting && (
                  <Spinner
                    size="sm"
                    className="border-white border-t-transparent"
                  />
                )}
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {addSeatsEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seats-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h2
              id="add-seats-title"
              className="text-lg font-semibold text-slate-900"
            >
              Add seats
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {addSeatsEvent.name} (currently {addSeatsEvent.seatsAvailable}{' '}
              available)
            </p>

            <form
              onSubmit={(e) => void handleAddSeatsSubmit(e)}
              noValidate
              className="mt-4 space-y-4"
            >
              <div>
                <label
                  htmlFor="add-seats-count"
                  className="block text-sm font-medium text-slate-700"
                >
                  Seats to add
                </label>
                <input
                  id="add-seats-count"
                  type="number"
                  min={1}
                  step={1}
                  value={seatsInput}
                  onChange={(e) => setSeatsInput(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
                {addSeatsError && (
                  <p
                    role="alert"
                    className="mt-2 text-sm font-medium text-rose-600"
                  >
                    {addSeatsError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeAddSeatsModal}
                  disabled={isAddingSeats}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingSeats}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isAddingSeats && (
                    <Spinner
                      size="sm"
                      className="border-white border-t-transparent"
                    />
                  )}
                  {isAddingSeats ? 'Adding...' : 'Add seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
