import mongoose from 'mongoose';
import { AppError } from '../errors/AppError';
import Event from '../models/Event';
import { EventDTO, serializeEvent } from '../utils/serializeEvent';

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

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createEvent(input: CreateEventInput): Promise<EventDTO> {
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
  const query: Record<string, unknown> = {};

  const dateTimeFilter: Record<string, Date> = { $gt: new Date() };
  if (filters.from !== undefined && filters.from !== '') {
    dateTimeFilter.$gte = new Date(filters.from);
  }
  if (filters.to !== undefined && filters.to !== '') {
    dateTimeFilter.$lte = new Date(filters.to);
  }
  query.dateTime = dateTimeFilter;

  if (typeof filters.name === 'string' && filters.name !== '') {
    query.name = new RegExp(escapeRegex(filters.name), 'i');
  }

  if (typeof filters.venue === 'string' && filters.venue !== '') {
    query.venue = new RegExp(escapeRegex(filters.venue), 'i');
  }

  if (typeof filters.category === 'string' && filters.category !== '') {
    query.category = new RegExp(`^${escapeRegex(filters.category)}$`, 'i');
  }

  if (
    (filters.minPrice !== undefined && filters.minPrice !== '') ||
    (filters.maxPrice !== undefined && filters.maxPrice !== '')
  ) {
    const priceFilter: Record<string, number> = {};
    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      priceFilter.$gte = Number(filters.minPrice);
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      priceFilter.$lte = Number(filters.maxPrice);
    }
    query.price = priceFilter;
  }

  const events = await Event.find(query).sort({ dateTime: 1 });

  return events.map(serializeEvent);
}

export async function updateEvent(
  id: string,
  input: Record<string, unknown>
): Promise<EventDTO> {
  assertValidObjectId(id);

  const updates: Record<string, unknown> = {};
  for (const field of UPDATABLE_EVENT_FIELDS) {
    if (input[field] !== undefined) {
      updates[field] = input[field];
    }
  }

  const updatedEvent = await Event.findByIdAndUpdate(id, updates, {
    returnDocument: 'after',
  });
  if (!updatedEvent) {
    throw new AppError('Event not found', 404);
  }

  return serializeEvent(updatedEvent);
}

export async function deleteEvent(id: string): Promise<void> {
  assertValidObjectId(id);

  const deletedEvent = await Event.findByIdAndDelete(id);
  if (!deletedEvent) {
    throw new AppError('Event not found', 404);
  }
}
