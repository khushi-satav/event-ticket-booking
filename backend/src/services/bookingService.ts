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

export interface BookingEventSummary {
  id: string;
  name: string;
  venue: string;
  dateTime: Date;
}

export interface UserBookingDTO extends BookingDTO {
  event: BookingEventSummary | null;
}

interface PopulatedEventRef {
  _id: { toString(): string };
  name: string;
  venue: string;
  dateTime: Date;
}

function isPopulatedEvent(value: unknown): value is PopulatedEventRef {
  return (
    typeof value === 'object' &&
    value !== null &&
    '_id' in value &&
    'name' in value &&
    'venue' in value &&
    'dateTime' in value
  );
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

async function findEventOrThrow(eventId: string) {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('Event not found', 404);
  }

  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  return event;
}

async function findBookingOrThrow(bookingId: string) {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new AppError('Booking not found', 404);
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  return booking;
}

function assertBookingOwner(
  booking: { userId: { toString(): string } },
  userId: string
): void {
  if (booking.userId.toString() !== userId) {
    throw new AppError('You can only cancel your own bookings', 403);
  }
}

async function assertBookingCancellable(booking: {
  status: string;
  eventId: { toString(): string };
}): Promise<void> {
  if (booking.status === 'CANCELLED') {
    throw new AppError('Booking is already cancelled', 400);
  }

  const event = await findEventOrThrow(booking.eventId.toString());
  assertEventNotStarted(event);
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

  const event = await findEventOrThrow(eventId);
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

export async function listUserBookings(
  userId: string
): Promise<UserBookingDTO[]> {
  const bookings = await Booking.find({ userId })
    .populate('eventId', 'name venue dateTime')
    .sort({ bookedAt: -1 });

  return bookings.map((booking) => {
    const populatedEvent = isPopulatedEvent(booking.eventId)
      ? booking.eventId
      : null;

    const baseBooking = serializeBooking({
      _id: booking._id,
      eventId: populatedEvent
        ? populatedEvent._id
        : (booking.eventId ?? { toString: () => '' }),
      userId: booking.userId,
      tickets: booking.tickets,
      totalPrice: booking.totalPrice,
      status: booking.status,
      bookedAt: booking.bookedAt,
    });

    return {
      ...baseBooking,
      event: populatedEvent
        ? {
            id: populatedEvent._id.toString(),
            name: populatedEvent.name,
            venue: populatedEvent.venue,
            dateTime: populatedEvent.dateTime,
          }
        : null,
    };
  });
}

export async function cancelBooking(
  userId: string,
  bookingId: string
): Promise<BookingDTO> {
  const booking = await findBookingOrThrow(bookingId);
  assertBookingOwner(booking, userId);
  await assertBookingCancellable(booking);

  const cancelledBooking = await Booking.findOneAndUpdate(
    { _id: bookingId, status: 'CONFIRMED' },
    { status: 'CANCELLED' },
    { returnDocument: 'after' }
  );
  if (!cancelledBooking) {
    throw new AppError('Booking is already cancelled', 400);
  }

  await adjustEventSeats(
    cancelledBooking.eventId.toString(),
    cancelledBooking.tickets
  );

  return serializeBooking(cancelledBooking);
}
