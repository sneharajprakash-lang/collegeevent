import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';

const app = createApp();

let connectionPromise = null;

async function ensureDbConnected() {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  if (!connectionPromise) {
    connectionPromise = connectDB(process.env.MONGODB_URI).catch((err) => {
      connectionPromise = null;
      throw err;
    });
  }
  await connectionPromise;
}

export default async function handler(req, res) {
  await ensureDbConnected();
  return app(req, res);
}
