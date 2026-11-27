import mongoose from 'mongoose';
import { mongoUri } from './config/env';

export async function connectDB(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
