import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';

dotenv.config({ quiet: true });

interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

function buildEventPayload(overrides: Partial<EventPayload> = {}): EventPayload {
  const futureDateTime = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  return {
    code: 'EVT-101',
    name: 'Tech Conference 2027',
    venue: 'Convention Center',
    category: 'Technology',
    dateTime: futureDateTime,
    price: 1500,
    seatsAvailable: 100,
    ...overrides,
  };
}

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

function expectNonEmptyErrorMessage(body: Record<string, unknown>): void {
  const errorMessage = body.message ?? body.error;
  expect(typeof errorMessage).toBe('string');
  expect((errorMessage as string).length).toBeGreaterThan(0);
}

describe('POST /api/events', () => {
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

  it('creates an event and returns 201 with event details when called with an admin token', async () => {
    const adminToken = await getAdminToken();
    const payload = buildEventPayload();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.event).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        code: payload.code,
        name: payload.name,
        venue: payload.venue,
        category: payload.category,
        dateTime: expect.any(String),
        price: payload.price,
        seatsAvailable: payload.seatsAvailable,
      })
    );
    expect(new Date(response.body.event.dateTime).toISOString()).toBe(
      payload.dateTime
    );
  });

  it('returns 403 and an error message when called with a normal user token', async () => {
    const userToken = await getNormalUserToken();
    const payload = buildEventPayload();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload);

    expect(response.status).toBe(403);
    expectNonEmptyErrorMessage(response.body);
  });

  it('returns 401 when Authorization header is missing', async () => {
    const payload = buildEventPayload();

    const response = await request(app).post('/api/events').send(payload);

    expect(response.status).toBe(401);
  });

  it('returns 409 and an error message when creating an event with a duplicate code', async () => {
    const adminToken = await getAdminToken();
    const payload = buildEventPayload();

    const firstResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(firstResponse.status).toBe(201);

    const duplicateResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ code: payload.code, name: 'Another Event' }));

    expect(duplicateResponse.status).toBe(409);
    expectNonEmptyErrorMessage(duplicateResponse.body);
  });
});
