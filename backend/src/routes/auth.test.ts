import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';

dotenv.config({ quiet: true });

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

  it('hashes the password before saving user to the database', async () => {
    const payload = {
      name: 'Hash Test User',
      email: 'hashtest@example.com',
      password: 'Password123!',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(response.status).toBe(201);

    const savedUser = await mongoose.connection
      .collection('users')
      .findOne({ email: payload.email });

    expect(savedUser).not.toBeNull();
    expect(typeof savedUser?.password).toBe('string');
    expect(savedUser?.password).not.toBe(payload.password);

    const isMatch = await bcrypt.compare(
      payload.password,
      savedUser?.password as string
    );
    expect(isMatch).toBe(true);
  });

  it('returns 409 when registering with an already existing email', async () => {
    const payload = {
      name: 'Duplicate User',
      email: 'duplicate@example.com',
      password: 'Password123!',
    };

    const firstResponse = await request(app)
      .post('/api/auth/register')
      .send(payload);
    expect(firstResponse.status).toBe(201);

    const secondResponse = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(secondResponse.status).toBe(409);
    const errorMessage = secondResponse.body.message ?? secondResponse.body.error;
    expect(typeof errorMessage).toBe('string');
    expect(errorMessage.length).toBeGreaterThan(0);
  });

  it('returns 400 when registering with missing name', async () => {
    const payload = {
      email: 'missingname@example.com',
      password: 'Password123!',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(response.status).toBe(400);
    const errorMessage = response.body.message ?? response.body.error;
    expect(typeof errorMessage).toBe('string');
    expect(errorMessage.length).toBeGreaterThan(0);
  });

  it('returns 400 when registering with an invalid email format', async () => {
    const payload = {
      name: 'Invalid Email User',
      email: 'not-an-email',
      password: 'Password123!',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(response.status).toBe(400);
    const errorMessage = response.body.message ?? response.body.error;
    expect(typeof errorMessage).toBe('string');
    expect(errorMessage.length).toBeGreaterThan(0);
  });

  it('returns 400 when registering with a password shorter than 8 characters', async () => {
    const payload = {
      name: 'Short Password User',
      email: 'shortpass@example.com',
      password: 'abc123',
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(response.status).toBe(400);
    const errorMessage = response.body.message ?? response.body.error;
    expect(typeof errorMessage).toBe('string');
    expect(errorMessage.length).toBeGreaterThan(0);
  });
});

describe('POST /api/auth/login', () => {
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

  it('logs in a registered user with valid credentials and returns 200 with token and user without password', async () => {
    const userPayload = {
      name: 'Login User',
      email: 'login@example.com',
      password: 'Password123!',
    };

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send(userPayload);
    expect(registerResponse.status).toBe(201);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: userPayload.email,
        password: userPayload.password,
      });

    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe('string');
    expect(response.body.token.length).toBeGreaterThan(0);
    expect(response.body.user).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: userPayload.name,
        email: userPayload.email,
        role: expect.any(String),
      })
    );
    expect(response.body.user).not.toHaveProperty('password');
  });

  it('returns 401 when logging in with a wrong password', async () => {
    const userPayload = {
      name: 'Wrong Password User',
      email: 'wrongpass@example.com',
      password: 'Password123!',
    };

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send(userPayload);
    expect(registerResponse.status).toBe(201);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: userPayload.email,
        password: 'WrongPassword123!',
      });

    expect(response.status).toBe(401);
    const errorMessage = response.body.message ?? response.body.error;
    expect(typeof errorMessage).toBe('string');
    expect(errorMessage.length).toBeGreaterThan(0);
  });

  it('returns 401 when logging in with an unknown email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'unknown@example.com',
        password: 'Password123!',
      });

    expect(response.status).toBe(401);
    const errorMessage = response.body.message ?? response.body.error;
    expect(typeof errorMessage).toBe('string');
    expect(errorMessage.length).toBeGreaterThan(0);
  });
});
