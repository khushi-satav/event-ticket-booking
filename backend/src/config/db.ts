import mongoose from 'mongoose';

export const connectDB = async (uri: string): Promise<void> => {
  await mongoose.connect(uri);
};

export const disconnectDB = async (): Promise<void> => {
  await mongoose.disconnect();
};
