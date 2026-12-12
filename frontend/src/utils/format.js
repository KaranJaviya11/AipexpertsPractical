const dateFormatter = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const relativeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

/** Due dates are stored as midnight UTC, so they are shown in UTC to keep the same day. */
const dueDateFormatter = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export const formatDate = (value) => (value ? dateFormatter.format(new Date(value)) : '—');
export const formatDateTime = (value) => (value ? dateTimeFormatter.format(new Date(value)) : '—');
export const formatDueDate = (value) => (value ? dueDateFormatter.format(new Date(value)) : '—');

const UNITS = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** "5 minutes ago", "yesterday", "just now". */
export const formatRelative = (value) => {
  if (!value) {
    return '—';
  }
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return relativeFormatter.format(Math.round(seconds / size), unit);
    }
  }
  return 'just now';
};

/** "2026-12-31" for <input type="date"> (UTC day, matching how due dates are stored). */
export const toDateInputValue = (value) =>
  value ? new Date(value).toISOString().slice(0, 10) : '';

/** Today's date as "YYYY-MM-DD" in UTC (min value for due dates). */
export const todayInputValue = () => new Date().toISOString().slice(0, 10);

const startOfTodayUtc = () => {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
};

/** Same rule as the backend: not DONE and due before today (UTC). */
export const isOverdue = (dueDate, status) =>
  Boolean(dueDate) && status !== 'DONE' && new Date(dueDate).getTime() < startOfTodayUtc();

export const isDueToday = (dueDate) => {
  if (!dueDate) {
    return false;
  }
  const time = new Date(dueDate).getTime();
  const start = startOfTodayUtc();
  return time >= start && time < start + 24 * 3600 * 1000;
};

/** "John Doe" -> "JD" */
export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';
