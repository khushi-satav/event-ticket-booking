import mongoose, { Schema } from 'mongoose';

export interface IEvent {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
  createdAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    venue: { type: String, required: true },
    category: { type: String, required: true },
    dateTime: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const Event = mongoose.model<IEvent>('Event', eventSchema);

export default Event;
