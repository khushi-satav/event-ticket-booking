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

async function createEvent(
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
    code: 'EVT-CANCEL-101',
    name: 'Cancel Booking Test Event',
    venue: 'Main Auditorium',
    category: 'Music',
    dateTime: futureDateTime,
    price: 100,
    seatsAvailable: 10,
    ...overrides,
  });
}

function expectNonEmptyErrorMessage(body: Record<string, unknown>): void {
  const errorMessage = body.message ?? body.error;
  expect(typeof errorMessage).toBe('string');
  expect((errorMessage as string).length).toBeGreaterThan(0);
}

describe('POST /api/bookings/:id/cancel', () => {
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

  it('allows the booking owner to cancel a CONFIRMED future booking and returns 200 with status CANCELLED', async () => {
    const owner = await registerAndLoginUser('Owner User', 'owner@example.com');
    const createdEvent = await createEvent({ seatsAvailable: 10 });
    const createdBooking = await Booking.create({
      userId: owner.userId,
      eventId: createdEvent._id,
      tickets: 2,
      totalPrice: 200,
      status: 'CONFIRMED',
    });

    const response = await request(app)
      .post(`/api/bookings/${createdBooking._id.toString()}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect(response.status).toBe(200);
    expect(response.body.booking).toEqual(
      expect.objectContaining({
        id: createdBooking._id.toString(),
        status: 'CANCELLED',
      })
    );

    const updatedBooking = await Booking.findById(createdBooking._id);
    expect(updatedBooking?.status).toBe('CANCELLED');
  });

  it('increments event seatsAvailable by the booking tickets count after cancellation', async () => {
    const owner = await registerAndLoginUser('Owner User', 'owner@example.com');
    const createdEvent = await createEvent({ seatsAvailable: 10 });
    const createdBooking = await Booking.create({
      userId: owner.userId,
      eventId: createdEvent._id,
      tickets: 3,
      totalPrice: 300,
      status: 'CONFIRMED',
    });

    const response = await request(app)
      .post(`/api/bookings/${createdBooking._id.toString()}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect(response.status).toBe(200);

    const updatedEvent = await Event.findById(createdEvent._id);
    expect(updatedEvent).not.toBeNull();
    expect(updatedEvent?.seatsAvailable).toBe(13);
  });

  it('returns 403 without modifying booking status or seatsAvailable when another user attempts to cancel', async () => {
    const owner = await registerAndLoginUser('Owner User', 'owner@example.com');
    const otherUser = await registerAndLoginUser(
      'Other User',
      'other@example.com'
    );
    const createdEvent = await createEvent({ seatsAvailable: 10 });
    const createdBooking = await Booking.create({
      userId: owner.userId,
      eventId: createdEvent._id,
      tickets: 3,
      totalPrice: 300,
      status: 'CONFIRMED',
    });

    const response = await request(app)
      .post(`/api/bookings/${createdBooking._id.toString()}/cancel`)
      .set('Authorization', `Bearer ${otherUser.token}`);

    expect(response.status).toBe(403);

    const unchangedBooking = await Booking.findById(createdBooking._id);
    expect(unchangedBooking?.status).toBe('CONFIRMED');

    const unchangedEvent = await Event.findById(createdEvent._id);
    expect(unchangedEvent?.seatsAvailable).toBe(10);
  });

  it('returns 400 and an error message without modifying seatsAvailable when cancelling a past event booking', async () => {
    const owner = await registerAndLoginUser('Owner User', 'owner@example.com');
    const pastEvent = await createEvent({
      code: 'EVT-PAST-CANCEL',
      dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
      seatsAvailable: 10,
    });
    const createdBooking = await Booking.create({
      userId: owner.userId,
      eventId: pastEvent._id,
      tickets: 2,
      totalPrice: 200,
      status: 'CONFIRMED',
    });

    const response = await request(app)
      .post(`/api/bookings/${createdBooking._id.toString()}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect(response.status).toBe(400);
    expectNonEmptyErrorMessage(response.body);

    const unchangedEvent = await Event.findById(pastEvent._id);
    expect(unchangedEvent?.seatsAvailable).toBe(10);

    const unchangedBooking = await Booking.findById(createdBooking._id);
    expect(unchangedBooking?.status).toBe('CONFIRMED');
  });

  it('returns 400 or 409 and an error message without incrementing seatsAvailable when cancelling an already cancelled booking', async () => {
    const owner = await registerAndLoginUser('Owner User', 'owner@example.com');
    const createdEvent = await createEvent({ seatsAvailable: 10 });
    const cancelledBooking = await Booking.create({
      userId: owner.userId,
      eventId: createdEvent._id,
      tickets: 2,
      totalPrice: 200,
      status: 'CANCELLED',
    });

    const response = await request(app)
      .post(`/api/bookings/${cancelledBooking._id.toString()}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect([400, 409]).toContain(response.status);
    expectNonEmptyErrorMessage(response.body);

    const unchangedEvent = await Event.findById(createdEvent._id);
    expect(unchangedEvent?.seatsAvailable).toBe(10);
  });

  it('returns 404 and an error message when cancelling a nonexistent booking id', async () => {
    const owner = await registerAndLoginUser('Owner User', 'owner@example.com');
    const nonexistentId = new mongoose.Types.ObjectId().toString();

    const response = await request(app)
      .post(`/api/bookings/${nonexistentId}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect(response.status).toBe(404);
    expectNonEmptyErrorMessage(response.body);
  });

  it('returns 401 when Authorization header is missing', async () => {
    const owner = await registerAndLoginUser('Owner User', 'owner@example.com');
    const createdEvent = await createEvent({ seatsAvailable: 10 });
    const createdBooking = await Booking.create({
      userId: owner.userId,
      eventId: createdEvent._id,
      tickets: 2,
      totalPrice: 200,
      status: 'CONFIRMED',
    });

    const response = await request(app).post(
      `/api/bookings/${createdBooking._id.toString()}/cancel`
    );

    expect(response.status).toBe(401);
  });
});
