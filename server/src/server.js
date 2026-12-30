import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import Event from './models/Event.js';
import Registration from './models/Registration.js';
import { seedDatabase } from './seed/seedData.js';

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus_event_hub';

async function startServer() {
  try {
    await connectDB(MONGODB_URI);
    console.log('Connected to MongoDB');
  } catch (error) {
    if (process.env.NODE_ENV === 'production') {
      console.error('Failed to connect to MongoDB:', error.message);
      process.exit(1);
    }

    console.warn(`Local MongoDB unavailable (${error.message}). Starting in-memory MongoDB replica set for dev...`);
    const { MongoMemoryReplSet } = await import('mongodb-memory-server');
    const localBin = path.resolve(process.cwd(), '.cache/mongodb-binaries/mongod.exe');
    const replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
      binary: fs.existsSync(localBin)
        ? { systemBinary: localBin }
        : { downloadDir: path.resolve(process.cwd(), '.cache/mongodb-binaries') },
    });
    await connectDB(replSet.getUri());
    await Registration.syncIndexes();
    const eventCount = await Event.countDocuments();
    if (eventCount === 0) {
      const { admin, students, events } = await seedDatabase({ clearExisting: false });
      console.log(`Auto-seeded ${events.length} events, ${students.length} students, and admin (${admin.email}).`);
    }
  }

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT} (DB state: ${mongoose.connection.readyState})`);
  });
}

startServer();
