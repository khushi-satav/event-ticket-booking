import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';

dotenv.config();

describe('POST /api/auth/register', () => {
  beforeAll(async () => {
    const uri = process.env.MONGODB_URI_TEST;
    if (!uri) {
      throw new Error('MONGODB_URI_TEST is not defined in environment variables');
    }

    await connectDB(uri);
  });

  afterEach(async () => {
    await mongoose.connection.collection('users').deleteMany({});
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('registers a new user and returns 201 with user details without password', async () => {
    const payload = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'Password123!',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: payload.name,
        email: payload.email,
        role: expect.any(String),
      })
    );
    expect(response.body.user).not.toHaveProperty('password');
  });
});
