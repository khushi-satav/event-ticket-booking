import mongoose from 'mongoose';
import { AppError } from '../errors/AppError';
import Booking from '../models/Booking';
import Event from '../models/Event';

export interface BookingDTO {
  id: string;
  eventId: string;
  userId: string;
  tickets: number;
  totalPrice: number;
  status: string;
  bookedAt: Date;
}

export interface SerializableBooking {
  _id: { toString(): string };
  eventId: { toString(): string };
  userId: { toString(): string };
  tickets: number;
  totalPrice: number;
  status: string;
  bookedAt: Date;
}

function assertValidTicketCount(tickets: unknown): asserts tickets is number {
  if (
    typeof tickets !== 'number' ||
    !Number.isInteger(tickets) ||
    tickets < 1
  ) {
    throw new AppError('Tickets must be a whole number of at least 1', 400);
  }
}

function assertEventNotStarted(event: { dateTime: Date }): void {
  if (event.dateTime <= new Date()) {
    throw new AppError('Event has already started', 400);
  }
}

export function serializeBooking(booking: SerializableBooking): BookingDTO {
  return {
    id: booking._id.toString(),
    eventId: booking.eventId.toString(),
    userId: booking.userId.toString(),
    tickets: booking.tickets,
    totalPrice: booking.totalPrice,
    status: booking.status,
    bookedAt: booking.bookedAt,
  };
}

async function adjustEventSeats(
  eventId: string,
  seatDelta: number
): Promise<void> {
  const filter =
    seatDelta < 0
      ? { _id: eventId, seatsAvailable: { $gte: -seatDelta } }
      : { _id: eventId };

  const updatedEvent = await Event.findOneAndUpdate(
    filter,
    { $inc: { seatsAvailable: seatDelta } },
    { returnDocument: 'after' }
  );

  if (!updatedEvent) {
    throw seatDelta < 0
      ? new AppError('Not enough seats available', 400)
      : new AppError('Event not found', 404);
  }
}

export async function bookTickets(
  userId: string,
  eventId: string,
  tickets: unknown
): Promise<BookingDTO> {
  assertValidTicketCount(tickets);

  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('Event not found', 404);
  }

  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  assertEventNotStarted(event);

  const totalPrice = event.price * tickets;

  await adjustEventSeats(eventId, -tickets);

  const booking = await Booking.create({
    userId,
    eventId,
    tickets,
    totalPrice,
  });

  return serializeBooking(booking);
}
