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

export async function bookTickets(
  userId: string,
  eventId: string,
  tickets: unknown
): Promise<BookingDTO> {
  if (
    typeof tickets !== 'number' ||
    !Number.isInteger(tickets) ||
    tickets < 1
  ) {
    throw new AppError('Tickets must be a whole number of at least 1', 400);
  }

  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('Event not found', 404);
  }

  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  if (event.dateTime <= new Date()) {
    throw new AppError('Event has already started', 400);
  }

  const totalPrice = event.price * tickets;

  const updatedEvent = await Event.findOneAndUpdate(
    { _id: eventId, seatsAvailable: { $gte: tickets } },
    { $inc: { seatsAvailable: -tickets } },
    { returnDocument: 'after' }
  );
  if (!updatedEvent) {
    throw new AppError('Not enough seats available', 400);
  }

  const booking = await Booking.create({
    userId,
    eventId,
    tickets,
    totalPrice,
  });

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
