import mongoose from 'mongoose';
import { AppError } from '../errors/AppError';
import Event from '../models/Event';
import { EventDTO, serializeEvent } from '../utils/serializeEvent';
import { validateEventInput } from '../validators/eventValidator';

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date | string;
  price: number;
  seatsAvailable: number;
}

export interface SearchEventsFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: Date | string;
  to?: Date | string;
  minPrice?: number | string;
  maxPrice?: number | string;
}

const UPDATABLE_EVENT_FIELDS = [
  'code',
  'name',
  'venue',
  'category',
  'dateTime',
  'price',
  'seatsAvailable',
] as const;

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: unknown }).code === 11000
  );
}

function assertValidObjectId(id: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Event not found', 404);
  }
}

function assertValidSeatCount(seats: unknown): asserts seats is number {
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    throw new AppError('Seats must be a whole number of at least 1', 400);
  }
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasFilterValue(value: unknown): value is string | number | Date {
  return value !== undefined && value !== '';
}

function buildDateTimeFilter(
  from?: Date | string,
  to?: Date | string
): Record<string, Date> {
  const filter: Record<string, Date> = { $gt: new Date() };
  if (hasFilterValue(from)) {
    filter.$gte = new Date(from);
  }
  if (hasFilterValue(to)) {
    filter.$lte = new Date(to);
  }
  return filter;
}

function buildPriceFilter(
  minPrice?: number | string,
  maxPrice?: number | string
): Record<string, number> | undefined {
  const filter: Record<string, number> = {};
  if (hasFilterValue(minPrice)) {
    filter.$gte = Number(minPrice);
  }
  if (hasFilterValue(maxPrice)) {
    filter.$lte = Number(maxPrice);
  }
  return Object.keys(filter).length > 0 ? filter : undefined;
}

function buildSearchQuery(
  filters: SearchEventsFilters
): Record<string, unknown> {
  const query: Record<string, unknown> = {
    dateTime: buildDateTimeFilter(filters.from, filters.to),
  };

  for (const field of ['name', 'venue'] as const) {
    const value = filters[field];
    if (typeof value === 'string' && value !== '') {
      query[field] = new RegExp(escapeRegex(value), 'i');
    }
  }

  if (typeof filters.category === 'string' && filters.category !== '') {
    query.category = new RegExp(`^${escapeRegex(filters.category)}$`, 'i');
  }

  const priceFilter = buildPriceFilter(filters.minPrice, filters.maxPrice);
  if (priceFilter) {
    query.price = priceFilter;
  }

  return query;
}

export async function createEvent(input: CreateEventInput): Promise<EventDTO> {
  validateEventInput(input);

  try {
    await Event.init();

    const { code, name, venue, category, dateTime, price, seatsAvailable } =
      input;
    const event = await Event.create({
      code,
      name,
      venue,
      category,
      dateTime,
      price,
      seatsAvailable,
    });

    return serializeEvent(event);
  } catch (err: unknown) {
    if (isDuplicateKeyError(err)) {
      throw new AppError('Event code already exists', 409);
    }

    throw err;
  }
}

export async function listUpcomingEvents(): Promise<EventDTO[]> {
  const events = await Event.find({ dateTime: { $gt: new Date() } }).sort({
    dateTime: 1,
  });

  return events.map(serializeEvent);
}

export async function searchEvents(
  filters: SearchEventsFilters = {}
): Promise<EventDTO[]> {
  const query = buildSearchQuery(filters);
  const events = await Event.find(query).sort({ dateTime: 1 });

  return events.map(serializeEvent);
}

export async function updateEvent(
  id: string,
  input: Record<string, unknown>
): Promise<EventDTO> {
  validateEventInput(input, { partial: true });
  assertValidObjectId(id);

  const updates: Record<string, unknown> = {};
  for (const field of UPDATABLE_EVENT_FIELDS) {
    if (input[field] !== undefined) {
      updates[field] = input[field];
    }
  }

  try {
    await Event.init();

    const updatedEvent = await Event.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
    });
    if (!updatedEvent) {
      throw new AppError('Event not found', 404);
    }

    return serializeEvent(updatedEvent);
  } catch (err: unknown) {
    if (isDuplicateKeyError(err)) {
      throw new AppError('Event code already exists', 409);
    }

    throw err;
  }
}

export async function deleteEvent(id: string): Promise<void> {
  assertValidObjectId(id);

  const deletedEvent = await Event.findByIdAndDelete(id);
  if (!deletedEvent) {
    throw new AppError('Event not found', 404);
  }
}

export async function addSeats(
  eventId: string,
  seats: unknown
): Promise<EventDTO> {
  assertValidSeatCount(seats);
  assertValidObjectId(eventId);

  const updatedEvent = await Event.findByIdAndUpdate(
    eventId,
    { $inc: { seatsAvailable: seats } },
    { returnDocument: 'after' }
  );
  if (!updatedEvent) {
    throw new AppError('Event not found', 404);
  }

  return serializeEvent(updatedEvent);
}
