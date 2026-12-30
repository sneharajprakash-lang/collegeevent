import { z } from 'zod';
import { DEPARTMENTS, EVENT_CATEGORIES, YEARS } from '../config/constants.js';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/\d/, 'Password must include at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character');

export const studentRegisterSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: passwordSchema,
  department: z.enum(DEPARTMENTS, { errorMap: () => ({ message: 'Please select a valid department' }) }),
  year: z.enum(YEARS, { errorMap: () => ({ message: 'Please select a valid year of study' }) }),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const eventBodySchema = z
  .object({
    name: z.string().trim().min(3, 'Event name must be at least 3 characters').max(150),
    category: z.enum(EVENT_CATEGORIES, { errorMap: () => ({ message: 'Please select a valid category' }) }),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(3000),
    requirements: z.string().trim().max(2000).optional().default(''),
    startAt: z.coerce.date({ required_error: 'Event start date/time is required' }),
    registrationDeadline: z.coerce.date({ required_error: 'Registration deadline is required' }),
    venue: z.string().trim().min(2, 'Venue is required').max(200),
    capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(10000),
    imageUrl: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((val) => !val || /^https?:\/\/.+/.test(val), 'Image URL must be a valid http/https URL'),
    isTeamEvent: z.boolean().optional().default(false),
    maxTeamSize: z.coerce.number().int().min(1).max(20).optional().default(1),
    allowCancellation: z.boolean().optional().default(true),
  })
  .refine((data) => data.registrationDeadline <= data.startAt, {
    message: 'Registration deadline must be on or before the event start time',
    path: ['registrationDeadline'],
  })
  .refine((data) => (data.isTeamEvent ? data.maxTeamSize >= 2 : true), {
    message: 'Team events must allow at least 2 members',
    path: ['maxTeamSize'],
  });

export const createRegistrationSchema = z.object({
  eventId: z.string().trim().min(1, 'Event is required'),
  registerNumber: z
    .string()
    .trim()
    .min(4, 'Register number is required')
    .max(30)
    .transform((v) => v.toUpperCase()),
  studentName: z.string().trim().min(2, 'Student name is required').max(100),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  college: z.string().trim().min(2, 'College name is required').max(150),
  department: z.enum(DEPARTMENTS, { errorMap: () => ({ message: 'Please select a valid department' }) }),
  year: z.enum(YEARS, { errorMap: () => ({ message: 'Please select a valid year of study' }) }),
  teamName: z.string().trim().max(100).optional().default(''),
  teamSize: z.coerce.number().int().min(1).max(20).optional().default(1),
});
