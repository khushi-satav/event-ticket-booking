import mongoose, { Schema, Types } from 'mongoose';

export interface IBooking {
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  tickets: number;
  totalPrice: number;
  status: string;
  bookedAt: Date;
}

const bookingSchema = new Schema<IBooking>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  tickets: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  status: { type: String, default: 'CONFIRMED' },
  bookedAt: { type: Date, default: Date.now },
});

const Booking = mongoose.model<IBooking>('Booking', bookingSchema);

export default Booking;
