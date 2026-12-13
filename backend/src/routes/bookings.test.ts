import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';
import Event from '../models/Event';

dotenv.config({ quiet: true });

interface NormalUserAuth {
  token: string;
  userId: string;
}

async function getNormalUserAuth(): Promise<NormalUserAuth> {
  const userPayload = {
    name: 'Normal User',
    email: 'normaluser@example.com',
    password: 'Password123!',
  };

  const registerResponse = await request(app)
    .post('/api/auth/register')
    .send(userPayload);
  expect(registerResponse.status).toBe(201);

  const loginResponse = await request(app).post('/api/auth/login').send({
    email: userPayload.email,
    password: userPayload.password,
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
    code: 'EVT-BOOK-101',
    name: 'Booking Test Event',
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

describe('POST /api/events/:id/book', () => {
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

  it('books tickets for a future event and returns 201 with booking details', async () => {
    const { token, userId } = await getNormalUserAuth();
    const createdEvent = await createFutureEvent({
      price: 100,
      seatsAvailable: 10,
    });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        eventId: createdEvent._id.toString(),
        userId,
        tickets: 2,
        totalPrice: 200,
        status: 'CONFIRMED',
        bookedAt: expect.any(String),
      })
    );
    expect(Number.isNaN(Date.parse(response.body.booking.bookedAt))).toBe(
      false
    );
  });

  it('decrements seatsAvailable in the database after a successful booking', async () => {
    const { token } = await getNormalUserAuth();
    const createdEvent = await createFutureEvent({
      price: 100,
      seatsAvailable: 10,
    });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);

    const updatedEvent = await Event.findById(createdEvent._id);
    expect(updatedEvent).not.toBeNull();
    expect(updatedEvent?.seatsAvailable).toBe(8);
  });

  it('returns 401 when Authorization header is missing', async () => {
    const createdEvent = await createFutureEvent({
      price: 100,
      seatsAvailable: 10,
    });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/book`)
      .send({ tickets: 2 });

    expect(response.status).toBe(401);
  });

  it('returns 404 and an error message when booking a nonexistent event id', async () => {
    const { token } = await getNormalUserAuth();
    const nonexistentId = new mongoose.Types.ObjectId().toString();

    const response = await request(app)
      .post(`/api/events/${nonexistentId}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(404);
    expectNonEmptyErrorMessage(response.body);
  });
});

describe('POST /api/events/:id/book validation rules', () => {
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

  it('returns 400 and an error message when tickets is 0 without modifying seatsAvailable', async () => {
    const { token } = await getNormalUserAuth();
    const createdEvent = await createFutureEvent({ seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 0 });

    expect(response.status).toBe(400);
    expectNonEmptyErrorMessage(response.body);

    const unchangedEvent = await Event.findById(createdEvent._id);
    expect(unchangedEvent?.seatsAvailable).toBe(10);
  });

  it('returns 400 when tickets is a non-integer or a string without modifying seatsAvailable', async () => {
    const { token } = await getNormalUserAuth();
    const createdEvent = await createFutureEvent({ seatsAvailable: 10 });

    const nonIntegerResponse = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1.5 });

    expect(nonIntegerResponse.status).toBe(400);

    const stringResponse = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: '2' });

    expect(stringResponse.status).toBe(400);

    const unchangedEvent = await Event.findById(createdEvent._id);
    expect(unchangedEvent?.seatsAvailable).toBe(10);
  });

  it('returns 400 when tickets is missing', async () => {
    const { token } = await getNormalUserAuth();
    const createdEvent = await createFutureEvent({ seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
  });

  it('returns 400 and an error message when requested tickets exceed seatsAvailable without modifying seats or creating a booking', async () => {
    const { token } = await getNormalUserAuth();
    const createdEvent = await createFutureEvent({ seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 11 });

    expect(response.status).toBe(400);
    expectNonEmptyErrorMessage(response.body);

    const unchangedEvent = await Event.findById(createdEvent._id);
    expect(unchangedEvent?.seatsAvailable).toBe(10);

    const bookingCount = await mongoose.connection
      .collection('bookings')
      .countDocuments({});
    expect(bookingCount).toBe(0);
  });

  it('returns 400 and an error message when booking a past event without modifying seatsAvailable', async () => {
    const { token } = await getNormalUserAuth();
    const pastEvent = await createFutureEvent({
      code: 'EVT-PAST-BOOK',
      dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000),
      seatsAvailable: 10,
    });

    const response = await request(app)
      .post(`/api/events/${pastEvent._id.toString()}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(400);
    expectNonEmptyErrorMessage(response.body);

    const unchangedEvent = await Event.findById(pastEvent._id);
    expect(unchangedEvent?.seatsAvailable).toBe(10);
  });
});
