import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the provided URI.
 * Uses strictQuery to prevent unexpected filter behavior.
 */
export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  return conn;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
