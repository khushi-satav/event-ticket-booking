import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';
import Event from '../models/Event';

dotenv.config({ quiet: true });

interface SerializedEventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

async function getNormalUserToken(): Promise<string> {
  const userPayload = {
    name: 'Search User',
    email: 'searchuser@example.com',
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

async function seedSearchEvents(nowMs: number): Promise<void> {
  await Event.insertMany([
    {
      code: 'EVT-PAST',
      name: 'Old Past Show',
      venue: 'Old Hall',
      category: 'Theater',
      dateTime: new Date(nowMs - 2 * DAY_MS),
      price: 200,
      seatsAvailable: 30,
    },
    {
      code: 'EVT-ROCK-LATE',
      name: 'Indie Rock Night',
      venue: 'Grand Arena West',
      category: 'Concert',
      dateTime: new Date(nowMs + 15 * DAY_MS),
      price: 100,
      seatsAvailable: 120,
    },
    {
      code: 'EVT-TECH',
      name: 'Tech Summit',
      venue: 'Convention Center',
      category: 'Conference',
      dateTime: new Date(nowMs + 20 * DAY_MS),
      price: 150,
      seatsAvailable: 200,
    },
    {
      code: 'EVT-ROCK-EARLY',
      name: 'ROCKFEST Live',
      venue: 'City Stadium',
      category: 'Festival',
      dateTime: new Date(nowMs + 5 * DAY_MS),
      price: 50,
      seatsAvailable: 90,
    },
    {
      code: 'EVT-JAZZ',
      name: 'Jazz Evening',
      venue: 'Blue Note Arena',
      category: 'Concert Special',
      dateTime: new Date(nowMs + 2 * DAY_MS),
      price: 40,
      seatsAvailable: 60,
    },
    {
      code: 'EVT-CONCERT-2',
      name: 'Symphony Gala',
      venue: 'Opera House',
      category: 'CONCERT',
      dateTime: new Date(nowMs + 10 * DAY_MS),
      price: 75,
      seatsAvailable: 80,
    },
  ]);
}

function expectAscendingCodes(
  events: SerializedEventItem[],
  expectedCodes: string[]
): void {
  expect(Array.isArray(events)).toBe(true);
  expect(events.map((event) => event.code)).toEqual(expectedCodes);

  for (let i = 1; i < events.length; i += 1) {
    const prevTime = new Date(events[i - 1].dateTime).getTime();
    const currTime = new Date(events[i].dateTime).getTime();
    expect(prevTime).toBeLessThanOrEqual(currTime);
  }
}

describe('GET /api/events/search', () => {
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

  it('filters events by partial case-insensitive name match', async () => {
    const userToken = await getNormalUserToken();
    await seedSearchEvents(Date.now());

    const response = await request(app)
      .get('/api/events/search?name=rock')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expectAscendingCodes(response.body.events, [
      'EVT-ROCK-EARLY',
      'EVT-ROCK-LATE',
    ]);
  });

  it('filters events by partial case-insensitive venue match', async () => {
    const userToken = await getNormalUserToken();
    await seedSearchEvents(Date.now());

    const response = await request(app)
      .get('/api/events/search?venue=arena')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expectAscendingCodes(response.body.events, ['EVT-JAZZ', 'EVT-ROCK-LATE']);
  });

  it('filters events by exact case-insensitive category match', async () => {
    const userToken = await getNormalUserToken();
    await seedSearchEvents(Date.now());

    const response = await request(app)
      .get('/api/events/search?category=concert')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expectAscendingCodes(response.body.events, [
      'EVT-CONCERT-2',
      'EVT-ROCK-LATE',
    ]);
  });

  it('filters events within the given from and to date range', async () => {
    const userToken = await getNormalUserToken();
    const nowMs = Date.now();
    await seedSearchEvents(nowMs);

    const from = new Date(nowMs + 4 * DAY_MS).toISOString();
    const to = new Date(nowMs + 12 * DAY_MS).toISOString();

    const response = await request(app)
      .get('/api/events/search')
      .query({ from, to })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expectAscendingCodes(response.body.events, [
      'EVT-ROCK-EARLY',
      'EVT-CONCERT-2',
    ]);
  });

  it('filters events within the inclusive minPrice and maxPrice range', async () => {
    const userToken = await getNormalUserToken();
    await seedSearchEvents(Date.now());

    const response = await request(app)
      .get('/api/events/search?minPrice=50&maxPrice=100')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expectAscendingCodes(response.body.events, [
      'EVT-ROCK-EARLY',
      'EVT-CONCERT-2',
      'EVT-ROCK-LATE',
    ]);
  });

  it('returns 401 when Authorization header is missing', async () => {
    const response = await request(app).get('/api/events/search');

    expect(response.status).toBe(401);
  });

  it('returns all upcoming events sorted by dateTime ascending when no filters are provided', async () => {
    const userToken = await getNormalUserToken();
    await seedSearchEvents(Date.now());

    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expectAscendingCodes(response.body.events, [
      'EVT-JAZZ',
      'EVT-ROCK-EARLY',
      'EVT-CONCERT-2',
      'EVT-ROCK-LATE',
      'EVT-TECH',
    ]);
  });
});
