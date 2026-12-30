import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import Student from '../src/models/Student.js';
import Admin from '../src/models/Admin.js';
import Event from '../src/models/Event.js';
import Registration from '../src/models/Registration.js';
import { EVENT_CATEGORIES, REGISTRATION_STATUS } from '../src/config/constants.js';

let mongoServer;

beforeAll(async () => {
  const localBin = path.resolve(process.cwd(), '.cache/mongodb-binaries/mongod.exe');
  mongoServer = await MongoMemoryServer.create({
    binary: fs.existsSync(localBin)
      ? { systemBinary: localBin }
      : { downloadDir: path.resolve(process.cwd(), '.cache/mongodb-binaries') },
  });
  await mongoose.connect(mongoServer.getUri());
  await Registration.syncIndexes();
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    Registration.deleteMany({}),
    Event.deleteMany({}),
    Student.deleteMany({}),
    Admin.deleteMany({}),
  ]);
});

describe('Phase 1: Database Models & Indexes', () => {
  it('excludes passwordHash from Student and Admin JSON serialization', async () => {
    const student = await Student.create({
      name: 'Arjun Karthik',
      email: 'arjun@mailamengg.edu',
      passwordHash: 'hashed_secret_value',
      department: 'CSE',
      year: '3rd Year',
    });

    const admin = await Admin.create({
      name: 'Admin User',
      email: 'admin@mailamengg.edu',
      passwordHash: 'admin_hashed_secret',
    });

    expect(student.toJSON().passwordHash).toBeUndefined();
    expect(admin.toJSON().passwordHash).toBeUndefined();
  });

  it('validates Event categories and deadline <= startAt', async () => {
    expect(EVENT_CATEGORIES).toHaveLength(7);

    const now = Date.now();
    await expect(
      Event.create({
        name: 'Invalid Deadline Event',
        category: 'Workshop',
        description: 'Testing deadline validation',
        startAt: new Date(now + 86400000),
        registrationDeadline: new Date(now + 172800000),
        venue: 'Block A',
        capacity: 50,
      })
    ).rejects.toThrow();
  });

  it('enforces one Confirmed registration per student per event via partial unique index', async () => {
    const student = await Student.create({
      name: 'Priya Dharshini',
      email: 'priya@mailamengg.edu',
      passwordHash: 'hashed_pw',
      department: 'ECE',
      year: '2nd Year',
    });

    const event = await Event.create({
      name: 'Hackathon 2027',
      category: 'Hackathon',
      description: '24-hour coding sprint',
      startAt: new Date(Date.now() + 7 * 86400000),
      registrationDeadline: new Date(Date.now() + 5 * 86400000),
      venue: 'Innovation Center',
      capacity: 100,
    });

    const baseReg = {
      student: student._id,
      event: event._id,
      registerNumber: 'MEC21EC042',
      studentName: student.name,
      email: student.email,
      mobile: '9876543210',
      college: 'Mailam Engineering College',
      department: 'ECE',
      year: '2nd Year',
    };

    const first = await Registration.create({
      ...baseReg,
      registrationId: 'MEC-2027-000001',
      status: REGISTRATION_STATUS.CONFIRMED,
    });

    await expect(
      Registration.create({
        ...baseReg,
        registrationId: 'MEC-2027-000002',
        status: REGISTRATION_STATUS.CONFIRMED,
      })
    ).rejects.toMatchObject({ code: 11000 });

    // Cancel first registration; re-registering should then succeed
    first.status = REGISTRATION_STATUS.CANCELLED;
    await first.save();

    const second = await Registration.create({
      ...baseReg,
      registrationId: 'MEC-2027-000003',
      status: REGISTRATION_STATUS.CONFIRMED,
    });
    expect(second.status).toBe(REGISTRATION_STATUS.CONFIRMED);
  });
});
