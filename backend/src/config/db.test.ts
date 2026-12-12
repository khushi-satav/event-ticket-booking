import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './db';

dotenv.config({ quiet: true });

describe('Database Connection', () => {
  afterAll(async () => {
    await disconnectDB();
  });

  it('should connect to MongoDB and set mongoose.connection.readyState to 1', async () => {
    const uri = process.env.MONGODB_URI_TEST;
    if (!uri) {
      throw new Error('MONGODB_URI_TEST is not defined in environment variables');
    }

    await connectDB(uri);

    expect(mongoose.connection.readyState).toBe(1);
  });
});
