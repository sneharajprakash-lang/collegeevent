import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seedData.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus_event_hub';

async function run() {
  await connectDB(MONGODB_URI);
  console.log('Connected to MongoDB for seeding...');
  const { admin, students, events } = await seedDatabase({ clearExisting: true });
  console.log(`Seeded 1 admin (${admin.email}), ${students.length} students, and ${events.length} events.`);
  await disconnectDB();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
