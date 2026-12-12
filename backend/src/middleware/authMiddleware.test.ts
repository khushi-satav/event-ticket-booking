import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';

dotenv.config({ quiet: true });

describe('GET /api/auth/me', () => {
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

  it('returns 401 and an error message when Authorization header is missing', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    const errorMessage = response.body.message ?? response.body.error;
    expect(typeof errorMessage).toBe('string');
    expect(errorMessage.length).toBeGreaterThan(0);
  });

  it('returns 401 and an error message when token is invalid', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.token.here');

    expect(response.status).toBe(401);
    const errorMessage = response.body.message ?? response.body.error;
    expect(typeof errorMessage).toBe('string');
    expect(errorMessage.length).toBeGreaterThan(0);
  });

  it('returns 200 and user details without password when a valid Bearer token is provided', async () => {
    const userPayload = {
      name: 'Auth Me User',
      email: 'authme@example.com',
      password: 'Password123!',
    };

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send(userPayload);
    expect(registerResponse.status).toBe(201);

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: userPayload.email,
        password: userPayload.password,
      });
    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe('string');

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginResponse.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        email: userPayload.email,
        role: expect.any(String),
      })
    );
    expect(response.body.user).not.toHaveProperty('password');
  });
});

describe('requireAdmin middleware', () => {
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

  it('returns 403 and an error message when a normal user token is provided', async () => {
    const userPayload = {
      name: 'Normal User',
      email: 'normaluser@example.com',
      password: 'Password123!',
    };

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send(userPayload);
    expect(registerResponse.status).toBe(201);

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: userPayload.email,
        password: userPayload.password,
      });
    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe('string');

    const response = await request(app)
      .get('/api/admin/ping')
      .set('Authorization', `Bearer ${loginResponse.body.token}`);

    expect(response.status).toBe(403);
    const errorMessage = response.body.message ?? response.body.error;
    expect(typeof errorMessage).toBe('string');
    expect(errorMessage.length).toBeGreaterThan(0);
  });

  it('returns 200 and { message: "pong" } when an admin user token is provided', async () => {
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

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: adminCredentials.email,
        password: adminCredentials.password,
      });
    expect(loginResponse.status).toBe(200);
    expect(typeof loginResponse.body.token).toBe('string');

    const response = await request(app)
      .get('/api/admin/ping')
      .set('Authorization', `Bearer ${loginResponse.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'pong' });
  });

  it('returns 401 when Authorization header is missing', async () => {
    const response = await request(app).get('/api/admin/ping');

    expect(response.status).toBe(401);
  });
});
