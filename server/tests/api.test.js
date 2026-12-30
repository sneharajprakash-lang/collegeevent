import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Admin from '../src/models/Admin.js';
import Student from '../src/models/Student.js';
import Event from '../src/models/Event.js';
import Registration from '../src/models/Registration.js';
import { seedDatabase } from '../src/seed/seedData.js';

let replSet;
let app;

function extractCookies(setCookieHeaders = []) {
  const cookieMap = {};
  for (const raw of setCookieHeaders) {
    const [pair] = raw.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      cookieMap[pair.slice(0, eqIndex)] = pair.slice(eqIndex + 1);
    }
  }
  const cookieHeader = Object.entries(cookieMap)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
  return { cookieHeader, csrfToken: cookieMap.ceh_csrf || '' };
}

beforeAll(async () => {
  const localBin = path.resolve(process.cwd(), '.cache/mongodb-binaries/mongod.exe');
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary: fs.existsSync(localBin)
      ? { systemBinary: localBin }
      : { downloadDir: path.resolve(process.cwd(), '.cache/mongodb-binaries') },
  });
  await mongoose.connect(replSet.getUri());
  await Registration.syncIndexes();
  app = createApp();
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) {
    await replSet.stop();
  }
});

beforeEach(async () => {
  await seedDatabase({ clearExisting: true });
});

describe('Campus Event Hub API Business Rules & Security', () => {
  it('rejects duplicate registration for the same student and event', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'arjun.cse@mailamengg.edu',
      password: 'Student@1234',
    });
    expect(loginRes.status).toBe(200);
    const { cookieHeader, csrfToken } = extractCookies(loginRes.headers['set-cookie']);

    const openEvent = await Event.findOne({
      name: 'Debug & Refactor Arena',
    });
    expect(openEvent).toBeTruthy();

    const payload = {
      eventId: openEvent._id.toString(),
      registerNumber: 'MEC23CS015',
      studentName: 'Arjun Karthik',
      email: 'arjun.cse@mailamengg.edu',
      mobile: '9876543210',
      college: 'Mailam Engineering College',
      department: 'CSE',
      year: '3rd Year',
      teamSize: 1,
    };

    const first = await request(app)
      .post('/api/registrations')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .send(payload);
    expect(first.status).toBe(201);
    expect(first.body.data.registration.registrationId).toMatch(/^MEC-\d{4}-[A-F0-9]{6}$/);

    const duplicate = await request(app)
      .post('/api/registrations')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .send(payload);
    expect(duplicate.status).toBe(409);
  });

  it('rejects registration when the event is full', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'arjun.cse@mailamengg.edu',
      password: 'Student@1234',
    });
    const { cookieHeader, csrfToken } = extractCookies(loginRes.headers['set-cookie']);

    const fullEvent = await Event.findOne({
      name: 'Full-Stack MERN & Cloud Deployment Lab',
    });
    expect(fullEvent.seatsTaken).toBe(fullEvent.capacity);

    const res = await request(app)
      .post('/api/registrations')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .send({
        eventId: fullEvent._id.toString(),
        registerNumber: 'MEC23CS015',
        studentName: 'Arjun Karthik',
        email: 'arjun.cse@mailamengg.edu',
        mobile: '9876543210',
        college: 'Mailam Engineering College',
        department: 'CSE',
        year: '3rd Year',
        teamSize: 1,
      });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/full/i);
  });

  it('rejects registration when the deadline has passed', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'priya.ece@mailamengg.edu',
      password: 'Student@1234',
    });
    const { cookieHeader, csrfToken } = extractCookies(loginRes.headers['set-cookie']);

    const closedEvent = await Event.findOne({
      name: 'CodeSprint Winter Qualifier',
    });
    expect(closedEvent.registrationDeadline.getTime()).toBeLessThan(Date.now());

    const res = await request(app)
      .post('/api/registrations')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .send({
        eventId: closedEvent._id.toString(),
        registerNumber: 'MEC24EC022',
        studentName: 'Priya Dharshini',
        email: 'priya.ece@mailamengg.edu',
        mobile: '9876543211',
        college: 'Mailam Engineering College',
        department: 'ECE',
        year: '2nd Year',
        teamSize: 1,
      });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/deadline/i);
  });

  it('blocks unauthorized access to admin routes and other students registrations', async () => {
    // Unauthenticated
    const unauthAdmin = await request(app).get('/api/admin/stats');
    expect(unauthAdmin.status).toBe(401);

    // Student accessing admin route
    const studentLogin = await request(app).post('/api/auth/login').send({
      email: 'arjun.cse@mailamengg.edu',
      password: 'Student@1234',
    });
    const arjunAuth = extractCookies(studentLogin.headers['set-cookie']);

    const forbiddenAdmin = await request(app)
      .get('/api/admin/stats')
      .set('Cookie', arjunAuth.cookieHeader);
    expect(forbiddenAdmin.status).toBe(403);

    // Arjun registers, Priya tries to cancel/view Arjun's registration
    const openEvent = await Event.findOne({ name: 'Debug & Refactor Arena' });
    const regRes = await request(app)
      .post('/api/registrations')
      .set('Cookie', arjunAuth.cookieHeader)
      .set('X-CSRF-Token', arjunAuth.csrfToken)
      .send({
        eventId: openEvent._id.toString(),
        registerNumber: 'MEC23CS015',
        studentName: 'Arjun Karthik',
        email: 'arjun.cse@mailamengg.edu',
        mobile: '9876543210',
        college: 'Mailam Engineering College',
        department: 'CSE',
        year: '3rd Year',
        teamSize: 1,
      });
    const regId = regRes.body.data.registration._id;

    const priyaLogin = await request(app).post('/api/auth/login').send({
      email: 'priya.ece@mailamengg.edu',
      password: 'Student@1234',
    });
    const priyaAuth = extractCookies(priyaLogin.headers['set-cookie']);

    const priyaCancel = await request(app)
      .patch(`/api/registrations/${regId}/cancel`)
      .set('Cookie', priyaAuth.cookieHeader)
      .set('X-CSRF-Token', priyaAuth.csrfToken);
    expect(priyaCancel.status).toBe(403);
  });

  it('releases seat exactly once on cancellation and supports PDF + CSV export', async () => {
    const studentLogin = await request(app).post('/api/auth/login').send({
      email: 'arjun.cse@mailamengg.edu',
      password: 'Student@1234',
    });
    const studentAuth = extractCookies(studentLogin.headers['set-cookie']);

    const openEvent = await Event.findOne({ name: 'Debug & Refactor Arena' });
    const initialSeats = openEvent.seatsTaken;

    const regRes = await request(app)
      .post('/api/registrations')
      .set('Cookie', studentAuth.cookieHeader)
      .set('X-CSRF-Token', studentAuth.csrfToken)
      .send({
        eventId: openEvent._id.toString(),
        registerNumber: 'MEC23CS015',
        studentName: '=CMD("calc")',
        email: 'arjun.cse@mailamengg.edu',
        mobile: '9876543210',
        college: 'Mailam Engineering College',
        department: 'CSE',
        year: '3rd Year',
        teamSize: 1,
      });
    expect(regRes.status).toBe(201);
    const regId = regRes.body.data.registration._id;

    const afterReg = await Event.findById(openEvent._id);
    expect(afterReg.seatsTaken).toBe(initialSeats + 1);

    // PDF download
    const pdfRes = await request(app)
      .get(`/api/registrations/${regId}/pdf`)
      .set('Cookie', studentAuth.cookieHeader);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    // Admin CSV export neutralizes formula injection
    const adminLogin = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@mailamengg.edu',
      password: 'Admin@1234',
    });
    const adminAuth = extractCookies(adminLogin.headers['set-cookie']);

    const csvRes = await request(app)
      .get('/api/admin/registrations/export')
      .set('Cookie', adminAuth.cookieHeader);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain(`"'=CMD(""calc"")"`);

    // Cancel once -> releases seat
    const cancel1 = await request(app)
      .patch(`/api/registrations/${regId}/cancel`)
      .set('Cookie', studentAuth.cookieHeader)
      .set('X-CSRF-Token', studentAuth.csrfToken);
    expect(cancel1.status).toBe(200);

    const afterCancel = await Event.findById(openEvent._id);
    expect(afterCancel.seatsTaken).toBe(initialSeats);

    // Second cancel rejected, seats unchanged
    const cancel2 = await request(app)
      .patch(`/api/registrations/${regId}/cancel`)
      .set('Cookie', studentAuth.cookieHeader)
      .set('X-CSRF-Token', studentAuth.csrfToken);
    expect(cancel2.status).toBe(400);
    const afterCancel2 = await Event.findById(openEvent._id);
    expect(afterCancel2.seatsTaken).toBe(initialSeats);
  });
});
