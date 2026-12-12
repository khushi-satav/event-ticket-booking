export interface EventDTO {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
}

export interface SerializableEvent {
  _id: { toString(): string };
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  price: number;
  seatsAvailable: number;
}

export function serializeEvent(event: SerializableEvent): EventDTO {
  return {
    id: event._id.toString(),
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime,
    price: event.price,
    seatsAvailable: event.seatsAvailable,
  };
}
