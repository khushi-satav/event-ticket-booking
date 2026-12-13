import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';
import Booking from '../models/Booking';
import Event from '../models/Event';

dotenv.config({ quiet: true });

interface UserAuth {
  token: string;
  userId: string;
}

async function registerAndLoginUser(
  name: string,
  email: string,
  password = 'Password123!'
): Promise<UserAuth> {
  const registerResponse = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });
  expect(registerResponse.status).toBe(201);

  const loginResponse = await request(app).post('/api/auth/login').send({
    email,
    password,
  });

  expect(loginResponse.status).toBe(200);
  expect(typeof loginResponse.body.token).toBe('string');
  expect(typeof loginResponse.body.user?.id).toBe('string');

  return {
    token: loginResponse.body.token as string,
    userId: loginResponse.body.user.id as string,
  };
}

async function createFutureEvent(
  overrides: Partial<{
    code: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
    price: number;
    seatsAvailable: number;
  }> = {}
) {
  const futureDateTime = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return Event.create({
    code: 'EVT-MYBOOK-101',
    name: 'My Bookings Test Event',
    venue: 'Main Auditorium',
    category: 'Music',
    dateTime: futureDateTime,
    price: 100,
    seatsAvailable: 50,
    ...overrides,
  });
}

describe('GET /api/bookings/me', () => {
  beforeAll(async () => {
    const uri = process.env.MONGODB_URI_TEST;
    if (!uri) {
      throw new Error('MONGODB_URI_TEST is not defined in environment variables');
    }

    await connectDB(uri);
  });

  afterEach(async () => {
    await mongoose.connection.collection('users').deleteMany({});
    await mongoose.connection.collection('events').deleteMany({});
    await mongoose.connection.collection('bookings').deleteMany({});
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('returns 200 and only User A bookings when User A has 2 bookings and User B has 1', async () => {
    const userA = await registerAndLoginUser('User A', 'usera@example.com');
    const userB = await registerAndLoginUser('User B', 'userb@example.com');
    const event1 = await createFutureEvent({ code: 'EVT-A-1', name: 'Event One' });
    const event2 = await createFutureEvent({ code: 'EVT-A-2', name: 'Event Two' });

    const bookingA1 = await Booking.create({
      userId: userA.userId,
      eventId: event1._id,
      tickets: 2,
      totalPrice: 200,
      status: 'CONFIRMED',
      bookedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    });
    const bookingA2 = await Booking.create({
      userId: userA.userId,
      eventId: event2._id,
      tickets: 1,
      totalPrice: 100,
      status: 'CONFIRMED',
      bookedAt: new Date(Date.now() - 60 * 60 * 1000),
    });
    const bookingB1 = await Booking.create({
      userId: userB.userId,
      eventId: event1._id,
      tickets: 4,
      totalPrice: 400,
      status: 'CONFIRMED',
      bookedAt: new Date(),
    });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userA.token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.bookings)).toBe(true);
    expect(response.body.bookings).toHaveLength(2);

    const returnedIds = response.body.bookings.map(
      (booking: { id: string }) => booking.id
    );
    expect(returnedIds).toContain(bookingA1._id.toString());
    expect(returnedIds).toContain(bookingA2._id.toString());
    expect(returnedIds).not.toContain(bookingB1._id.toString());
  });

  it('includes booking fields and event name, venue, and dateTime in each booking', async () => {
    const userA = await registerAndLoginUser('User A', 'usera@example.com');
    const eventDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    const createdEvent = await createFutureEvent({
      code: 'EVT-DETAILS-1',
      name: 'Symphony Night',
      venue: 'Grand Opera House',
      dateTime: eventDate,
      price: 250,
    });
    const bookedAt = new Date(Date.now() - 30 * 60 * 1000);

    const createdBooking = await Booking.create({
      userId: userA.userId,
      eventId: createdEvent._id,
      tickets: 3,
      totalPrice: 750,
      status: 'CONFIRMED',
      bookedAt,
    });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userA.token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);

    const booking = response.body.bookings[0];
    expect(booking).toEqual(
      expect.objectContaining({
        id: createdBooking._id.toString(),
        eventId: createdEvent._id.toString(),
        tickets: 3,
        totalPrice: 750,
        status: 'CONFIRMED',
        bookedAt: expect.any(String),
        event: expect.objectContaining({
          name: 'Symphony Night',
          venue: 'Grand Opera House',
          dateTime: expect.any(String),
        }),
      })
    );
    expect(new Date(booking.bookedAt).toISOString()).toBe(
      bookedAt.toISOString()
    );
    expect(new Date(booking.event.dateTime).toISOString()).toBe(
      eventDate.toISOString()
    );
  });

  it('returns bookings sorted by bookedAt in descending order (latest first)', async () => {
    const userA = await registerAndLoginUser('User A', 'usera@example.com');
    const createdEvent = await createFutureEvent({ code: 'EVT-SORT-1' });
    const now = Date.now();

    const oldestBooking = await Booking.create({
      userId: userA.userId,
      eventId: createdEvent._id,
      tickets: 1,
      totalPrice: 100,
      bookedAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
    });
    const latestBooking = await Booking.create({
      userId: userA.userId,
      eventId: createdEvent._id,
      tickets: 2,
      totalPrice: 200,
      bookedAt: new Date(now - 60 * 60 * 1000),
    });
    const middleBooking = await Booking.create({
      userId: userA.userId,
      eventId: createdEvent._id,
      tickets: 3,
      totalPrice: 300,
      bookedAt: new Date(now - 24 * 60 * 60 * 1000),
    });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userA.token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(3);
    expect(
      response.body.bookings.map((booking: { id: string }) => booking.id)
    ).toEqual([
      latestBooking._id.toString(),
      middleBooking._id.toString(),
      oldestBooking._id.toString(),
    ]);
  });

  it('returns 401 when Authorization header is missing', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
  });

  it('returns 200 and an empty bookings array when the user has no bookings', async () => {
    const userA = await registerAndLoginUser('User A', 'usera@example.com');

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userA.token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toEqual([]);
  });
});
