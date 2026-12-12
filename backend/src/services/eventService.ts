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
