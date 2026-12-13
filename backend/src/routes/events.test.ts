import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';
import Event from '../models/Event';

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

describe('GET /api/events', () => {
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

  it('returns 200 and only future events when called with a normal user token', async () => {
    const userToken = await getNormalUserToken();
    const now = Date.now();
    const pastDate = new Date(now - 24 * 60 * 60 * 1000);
    const futureDate1 = new Date(now + 2 * 24 * 60 * 60 * 1000);
    const futureDate2 = new Date(now + 5 * 24 * 60 * 60 * 1000);

    await Event.insertMany([
      {
        code: 'EVT-PAST',
        name: 'Past Event',
        venue: 'Old Hall',
        category: 'Music',
        dateTime: pastDate,
        price: 500,
        seatsAvailable: 20,
      },
      {
        code: 'EVT-FUTURE-1',
        name: 'Future Event One',
        venue: 'Main Arena',
        category: 'Technology',
        dateTime: futureDate1,
        price: 1000,
        seatsAvailable: 50,
      },
      {
        code: 'EVT-FUTURE-2',
        name: 'Future Event Two',
        venue: 'City Theater',
        category: 'Comedy',
        dateTime: futureDate2,
        price: 800,
        seatsAvailable: 80,
      },
    ]);

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.events)).toBe(true);
    expect(response.body.events).toHaveLength(2);

    const returnedCodes = response.body.events.map(
      (event: { code: string }) => event.code
    );
    expect(returnedCodes).toContain('EVT-FUTURE-1');
    expect(returnedCodes).toContain('EVT-FUTURE-2');
    expect(returnedCodes).not.toContain('EVT-PAST');
  });

  it('returns future events sorted by dateTime in ascending order', async () => {
    const userToken = await getNormalUserToken();
    const now = Date.now();
    const laterDate = new Date(now + 10 * 24 * 60 * 60 * 1000);
    const soonerDate = new Date(now + 2 * 24 * 60 * 60 * 1000);

    await Event.insertMany([
      {
        code: 'EVT-LATER',
        name: 'Later Event',
        venue: 'Grand Hall',
        category: 'Sports',
        dateTime: laterDate,
        price: 1200,
        seatsAvailable: 60,
      },
      {
        code: 'EVT-SOONER',
        name: 'Sooner Event',
        venue: 'Auditorium',
        category: 'Music',
        dateTime: soonerDate,
        price: 900,
        seatsAvailable: 40,
      },
    ]);

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(2);
    expect(response.body.events[0].code).toBe('EVT-SOONER');
    expect(response.body.events[1].code).toBe('EVT-LATER');
    expect(new Date(response.body.events[0].dateTime).getTime()).toBeLessThan(
      new Date(response.body.events[1].dateTime).getTime()
    );
  });

  it('returns 401 when Authorization header is missing', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
  });
});

describe('PUT /api/events/:id', () => {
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

  it('updates event details and returns 200 when called with an admin token', async () => {
    const adminToken = await getAdminToken();
    const createdEvent = await Event.create(buildEventPayload());
    const updates = {
      name: 'Updated Tech Conference',
      venue: 'New Grand Arena',
      price: 2200,
    };

    const response = await request(app)
      .put(`/api/events/${createdEvent._id.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(updates);

    expect(response.status).toBe(200);
    expect(response.body.event).toEqual(
      expect.objectContaining({
        id: createdEvent._id.toString(),
        code: createdEvent.code,
        name: updates.name,
        venue: updates.venue,
        category: createdEvent.category,
        price: updates.price,
        seatsAvailable: createdEvent.seatsAvailable,
      })
    );
  });

  it('returns 403 and an error message when called with a normal user token', async () => {
    const userToken = await getNormalUserToken();
    const createdEvent = await Event.create(buildEventPayload());

    const response = await request(app)
      .put(`/api/events/${createdEvent._id.toString()}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Unauthorized Update' });

    expect(response.status).toBe(403);
    expectNonEmptyErrorMessage(response.body);
  });

  it('returns 401 when Authorization header is missing', async () => {
    const createdEvent = await Event.create(buildEventPayload());

    const response = await request(app)
      .put(`/api/events/${createdEvent._id.toString()}`)
      .send({ name: 'Unauthenticated Update' });

    expect(response.status).toBe(401);
  });

  it('returns 404 and an error message when updating a nonexistent event id', async () => {
    const adminToken = await getAdminToken();
    const nonexistentId = new mongoose.Types.ObjectId().toString();

    const response = await request(app)
      .put(`/api/events/${nonexistentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Missing Event' });

    expect(response.status).toBe(404);
    expectNonEmptyErrorMessage(response.body);
  });

  it('returns 409 and an error message when updating an event code to a duplicate code', async () => {
    const adminToken = await getAdminToken();
    await Event.create(buildEventPayload({ code: 'EVT-A' }));
    const eventB = await Event.create(
      buildEventPayload({ code: 'EVT-B', name: 'Second Event' })
    );

    const response = await request(app)
      .put(`/api/events/${eventB._id.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'EVT-A' });

    expect(response.status).toBe(409);
    expectNonEmptyErrorMessage(response.body);

    const updatedEventB = await Event.findById(eventB._id);
    expect(updatedEventB).not.toBeNull();
    expect(updatedEventB?.code).toBe('EVT-B');
  });

  it('updates event code to a new unique code and returns 200 when called with an admin token', async () => {
    const adminToken = await getAdminToken();
    const createdEvent = await Event.create(
      buildEventPayload({ code: 'EVT-OLD' })
    );

    const response = await request(app)
      .put(`/api/events/${createdEvent._id.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'EVT-NEW' });

    expect(response.status).toBe(200);
    expect(response.body.event).toEqual(
      expect.objectContaining({
        id: createdEvent._id.toString(),
        code: 'EVT-NEW',
      })
    );
  });
});

describe('DELETE /api/events/:id', () => {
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

  it('deletes the event and returns 200 when called with an admin token', async () => {
    const adminToken = await getAdminToken();
    const createdEvent = await Event.create(buildEventPayload());

    const response = await request(app)
      .delete(`/api/events/${createdEvent._id.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    const deletedEvent = await Event.findById(createdEvent._id);
    expect(deletedEvent).toBeNull();
  });

  it('returns 403 and an error message when called with a normal user token without deleting the event', async () => {
    const userToken = await getNormalUserToken();
    const createdEvent = await Event.create(buildEventPayload());

    const response = await request(app)
      .delete(`/api/events/${createdEvent._id.toString()}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(403);
    expectNonEmptyErrorMessage(response.body);
    const existingEvent = await Event.findById(createdEvent._id);
    expect(existingEvent).not.toBeNull();
  });

  it('returns 401 when Authorization header is missing', async () => {
    const createdEvent = await Event.create(buildEventPayload());

    const response = await request(app).delete(
      `/api/events/${createdEvent._id.toString()}`
    );

    expect(response.status).toBe(401);
  });

  it('returns 404 and an error message when deleting a nonexistent event id', async () => {
    const adminToken = await getAdminToken();
    const nonexistentId = new mongoose.Types.ObjectId().toString();

    const response = await request(app)
      .delete(`/api/events/${nonexistentId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
    expectNonEmptyErrorMessage(response.body);
  });
});

describe('Event input validation', () => {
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

  it('returns 400 and an error message when creating an event with negative price without saving it', async () => {
    const adminToken = await getAdminToken();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ price: -10 }));

    expect(response.status).toBe(400);
    expectNonEmptyErrorMessage(response.body);
    expect(await Event.countDocuments()).toBe(0);
  });

  it('returns 400 when creating an event with negative or non-integer seatsAvailable', async () => {
    const adminToken = await getAdminToken();

    const negativeSeatsResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ code: 'EVT-NEG-SEATS', seatsAvailable: -5 }));
    expect(negativeSeatsResponse.status).toBe(400);

    const floatSeatsResponse = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ code: 'EVT-FLOAT-SEATS', seatsAvailable: 2.5 }));
    expect(floatSeatsResponse.status).toBe(400);
  });

  it('returns 400 when creating an event with an invalid dateTime', async () => {
    const adminToken = await getAdminToken();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(buildEventPayload({ dateTime: 'not-a-date' }));

    expect(response.status).toBe(400);
  });

  it('returns 400 and an error message when creating an event with a missing required field', async () => {
    const adminToken = await getAdminToken();
    const payload: Partial<EventPayload> = buildEventPayload();
    delete payload.name;

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

    expect(response.status).toBe(400);
    expectNonEmptyErrorMessage(response.body);
  });

  it('returns 400 and leaves event unchanged when updating with negative price', async () => {
    const adminToken = await getAdminToken();
    const createdEvent = await Event.create(buildEventPayload());

    const response = await request(app)
      .put(`/api/events/${createdEvent._id.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: -1 });

    expect(response.status).toBe(400);

    const unchangedEvent = await Event.findById(createdEvent._id);
    expect(unchangedEvent).not.toBeNull();
    expect(unchangedEvent?.price).toBe(createdEvent.price);
  });

  it('returns 400 and leaves event unchanged when updating with negative seatsAvailable', async () => {
    const adminToken = await getAdminToken();
    const createdEvent = await Event.create(buildEventPayload());

    const response = await request(app)
      .put(`/api/events/${createdEvent._id.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seatsAvailable: -1 });

    expect(response.status).toBe(400);

    const unchangedEvent = await Event.findById(createdEvent._id);
    expect(unchangedEvent).not.toBeNull();
    expect(unchangedEvent?.seatsAvailable).toBe(createdEvent.seatsAvailable);
  });
});
