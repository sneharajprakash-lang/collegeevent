const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Format a UTC ISO date string or Date into Indian Standard Time (IST).
 */
export function formatISTDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date) + ' IST'
  );
}

export function formatISTDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Convert a UTC ISO string into "YYYY-MM-DDTHH:mm" in IST for <input type="datetime-local" />.
 */
export function toIstInputValue(utcValue) {
  if (!utcValue) return '';
  const date = new Date(utcValue);
  if (Number.isNaN(date.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
}

/**
 * Convert an IST "YYYY-MM-DDTHH:mm" input string into a UTC ISO string.
 */
export function istInputToUtcIso(istLocalValue) {
  if (!istLocalValue) return '';
  return new Date(`${istLocalValue}:00+05:30`).toISOString();
}
