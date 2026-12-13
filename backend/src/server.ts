import 'dotenv/config';

import app from './app';
import { connectDB } from './config/db';

const port = Number(process.env.PORT) || 3000;

const startServer = async (): Promise<void> => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    console.error('MONGODB_URI is not defined in environment variables');
    process.exit(1);
  }

  try {
    await connectDB(mongoUri);
    console.log('MongoDB connected');

    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error);
    process.exit(1);
  }
};

void startServer();