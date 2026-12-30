import bcrypt from 'bcryptjs';
import Student from '../models/Student.js';
import Admin from '../models/Admin.js';
import { AppError, sendSuccess } from '../utils/AppError.js';
import { loginSchema, studentRegisterSchema } from '../utils/validation.js';
import {
  clearAuthCookies,
  ensureCsrfCookie,
  setAuthCookies,
  signAuthToken,
} from '../middleware/auth.js';

export async function registerStudent(req, res, next) {
  try {
    const parsed = studentRegisterSchema.parse(req.body);

    const existing = await Student.findOne({ email: parsed.email });
    if (existing) {
      return next(new AppError('An account with this email already exists', 409));
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const student = await Student.create({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      department: parsed.department,
      year: parsed.year,
    });

    const token = signAuthToken({ id: student._id.toString(), role: 'student' });
    setAuthCookies(res, token);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Student account created successfully',
      data: {
        user: { ...student.toJSON(), role: 'student' },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function loginStudent(req, res, next) {
  try {
    const parsed = loginSchema.parse(req.body);

    const student = await Student.findOne({ email: parsed.email }).select('+passwordHash');
    if (!student) {
      return next(new AppError('Invalid email or password', 401));
    }

    const isMatch = await bcrypt.compare(parsed.password, student.passwordHash);
    if (!isMatch) {
      return next(new AppError('Invalid email or password', 401));
    }

    const token = signAuthToken({ id: student._id.toString(), role: 'student' });
    setAuthCookies(res, token);

    return sendSuccess(res, {
      message: 'Logged in successfully',
      data: {
        user: { ...student.toJSON(), role: 'student' },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function loginAdmin(req, res, next) {
  try {
    const parsed = loginSchema.parse(req.body);

    const admin = await Admin.findOne({ email: parsed.email }).select('+passwordHash');
    if (!admin) {
      return next(new AppError('Invalid administrator credentials', 401));
    }

    const isMatch = await bcrypt.compare(parsed.password, admin.passwordHash);
    if (!isMatch) {
      return next(new AppError('Invalid administrator credentials', 401));
    }

    const token = signAuthToken({ id: admin._id.toString(), role: 'admin' });
    setAuthCookies(res, token);

    return sendSuccess(res, {
      message: 'Administrator logged in successfully',
      data: {
        user: { ...admin.toJSON(), role: 'admin' },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req, res) {
  clearAuthCookies(res);
  return sendSuccess(res, {
    message: 'Logged out successfully',
  });
}

export async function getMe(req, res) {
  ensureCsrfCookie(req, res);
  return sendSuccess(res, {
    message: 'Authenticated user fetched',
    data: {
      user: req.user,
    },
  });
}
