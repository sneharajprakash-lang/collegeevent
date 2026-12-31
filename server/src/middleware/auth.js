import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';
import Student from '../models/Student.js';
import Admin from '../models/Admin.js';

const COOKIE_NAME = process.env.COOKIE_NAME || 'ceh_token';
const CSRF_COOKIE_NAME = process.env.CSRF_COOKIE_NAME || 'ceh_csrf';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev_local_jwt_secret_change_in_production_32chars_min';
}

export function signAuthToken({ id, role }) {
  return jwt.sign({ sub: id, role }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export function setAuthCookies(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = isProd ? 'none' : 'lax';
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  return csrfToken;
}

export function ensureCsrfCookie(req, res) {
  if (req.cookies?.[CSRF_COOKIE_NAME]) {
    return req.cookies[CSRF_COOKIE_NAME];
  }
  const isProd = process.env.NODE_ENV === 'production';
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  return csrfToken;
}

export function clearAuthCookies(res) {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = isProd ? 'none' : 'lax';
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite,
    path: '/',
  });
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: isProd,
    sameSite,
    path: '/',
  });
}

/**
 * Double-submit CSRF protection for cookie-authenticated state-changing requests.
 */
export function verifyCsrf(req, _res, next) {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return next();
  }

  // Only enforce CSRF when an auth cookie is present (prevents cross-site cookie abuse)
  const hasAuthCookie = Boolean(req.cookies?.[COOKIE_NAME]);
  if (!hasAuthCookie) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get('X-CSRF-Token');

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(new AppError('Invalid or missing CSRF token', 403));
  }

  return next();
}

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.role === 'student') {
      const student = await Student.findById(decoded.sub);
      if (!student) {
        return next(new AppError('Account not found. Please log in again.', 401));
      }
      req.user = { ...student.toJSON(), role: 'student' };
      return next();
    }

    if (decoded.role === 'admin') {
      const admin = await Admin.findById(decoded.sub);
      if (!admin) {
        return next(new AppError('Admin account not found. Please log in again.', 401));
      }
      req.user = { ...admin.toJSON(), role: 'admin' };
      return next();
    }

    return next(new AppError('Invalid authentication role', 401));
  } catch {
    return next(new AppError('Invalid or expired session. Please log in again.', 401));
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to access this resource', 403));
    }
    return next();
  };
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
});
