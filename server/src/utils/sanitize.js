/**
 * Recursively strip MongoDB operator keys ($...) and __proto__/constructor
 * from request payloads to prevent NoSQL operator injection and prototype pollution.
 */
export function sanitizeObject(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeObject);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      clean[key] = sanitizeObject(val);
    }
    return clean;
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  return value;
}

export function sanitizeMiddleware(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  next();
}

/**
 * Neutralize CSV formula injection (Excel / Calc / Sheets) by prefixing
 * values starting with =, +, -, @, tab, or carriage return with a single quote.
 */
export function escapeCsvCell(raw) {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}
