/**
 * Operational error class for structured HTTP error responses.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Consistent JSON response helper.
 */
export function sendSuccess(res, { statusCode = 200, message = 'Success', data = null } = {}) {
  const payload = { success: true, message };
  if (data !== null) {
    payload.data = data;
  }
  return res.status(statusCode).json(payload);
}
