import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';
import Event from '../models/Event';

dotenv.config({ quiet: true });

async function getAdminToken(): Promise<string> {
  const adminCredentials = {
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'AdminPassword123!',
  };
  const hashedPassword = await bcrypt.hash(adminCredentials.password, 10);

  await mongoose.connection.collection('users').insertOne({
    name: adminCredentials.name,
    email: adminCredentials.email,
    password: hashedPassword,
    role: 'ADMIN',
  });

  const loginResponse = await request(app).post('/api/auth/login').send({
    email: adminCredentials.email,
    password: adminCredentials.password,
  });

  expect(loginResponse.status).toBe(200);
  expect(typeof loginResponse.body.token).toBe('string');

  return loginResponse.body.token as string;
}

async function getNormalUserToken(): Promise<string> {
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

  return loginResponse.body.token as string;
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
    code: 'EVT-SEATS-101',
    name: 'Add Seats Test Event',
    venue: 'Main Auditorium',
    category: 'Music',
    dateTime: futureDateTime,
    price: 100,
    seatsAvailable: 100,
    ...overrides,
  });
}

function expectNonEmptyErrorMessage(body: Record<string, unknown>): void {
  const errorMessage = body.message ?? body.error;
  expect(typeof errorMessage).toBe('string');
  expect((errorMessage as string).length).toBeGreaterThan(0);
}

describe('POST /api/events/:id/add-seats', () => {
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
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('adds 50 seats in the database and returns 200 when called with an admin token', async () => {
    const adminToken = await getAdminToken();
    const createdEvent = await createFutureEvent({ seatsAvailable: 100 });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(200);

    const updatedEvent = await Event.findById(createdEvent._id);
    expect(updatedEvent).not.toBeNull();
    expect(updatedEvent?.seatsAvailable).toBe(150);
  });

  it('returns 403 without modifying seatsAvailable when called with a normal user token', async () => {
    const userToken = await getNormalUserToken();
    const createdEvent = await createFutureEvent({ seatsAvailable: 100 });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(403);

    const unchangedEvent = await Event.findById(createdEvent._id);
    expect(unchangedEvent?.seatsAvailable).toBe(100);
  });

  it('returns 401 when Authorization header is missing', async () => {
    const createdEvent = await createFutureEvent({ seatsAvailable: 100 });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/add-seats`)
      .send({ seats: 50 });

    expect(response.status).toBe(401);
  });

  it('returns 400 without modifying seatsAvailable when seats is 0, negative, non-integer, or missing', async () => {
    const adminToken = await getAdminToken();
    const createdEvent = await createFutureEvent({ seatsAvailable: 100 });
    const invalidPayloads = [
      { seats: 0 },
      { seats: -10 },
      { seats: 12.5 },
      {},
    ];

    for (const payload of invalidPayloads) {
      const response = await request(app)
        .post(`/api/events/${createdEvent._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(response.status).toBe(400);
    }

    const unchangedEvent = await Event.findById(createdEvent._id);
    expect(unchangedEvent?.seatsAvailable).toBe(100);
  });

  it('returns 404 and an error message when adding seats to a nonexistent event id', async () => {
    const adminToken = await getAdminToken();
    const nonexistentId = new mongoose.Types.ObjectId().toString();

    const response = await request(app)
      .post(`/api/events/${nonexistentId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(404);
    expectNonEmptyErrorMessage(response.body);
  });

  it('returns the updated event with the new seatsAvailable value in the response', async () => {
    const adminToken = await getAdminToken();
    const createdEvent = await createFutureEvent({ seatsAvailable: 100 });

    const response = await request(app)
      .post(`/api/events/${createdEvent._id.toString()}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event).toEqual(
      expect.objectContaining({
        id: createdEvent._id.toString(),
        code: createdEvent.code,
        name: createdEvent.name,
        venue: createdEvent.venue,
        category: createdEvent.category,
        price: createdEvent.price,
        seatsAvailable: 150,
      })
    );
  });
});
