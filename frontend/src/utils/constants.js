/*
 * Enum values match the backend. Tailwind class strings are written out in full so
 * Tailwind can find them when it scans the source.
 */

export const ROLES = Object.freeze({ ADMIN: 'ADMIN', MANAGER: 'MANAGER', MEMBER: 'MEMBER' });

export const ISSUE_STATUSES = [
  { value: 'TODO', label: 'To Do', dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-700' },
  {
    value: 'IN_PROGRESS',
    label: 'In Progress',
    dot: 'bg-blue-500',
    badge: 'bg-blue-50 text-blue-700',
  },
  {
    value: 'IN_REVIEW',
    label: 'In Review',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700',
  },
  { value: 'DONE', label: 'Done', dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700' },
];

export const ISSUE_PRIORITIES = [
  { value: 'LOW', label: 'Low', badge: 'bg-slate-100 text-slate-600', icon: 'text-slate-400' },
  { value: 'MEDIUM', label: 'Medium', badge: 'bg-sky-50 text-sky-700', icon: 'text-sky-500' },
  { value: 'HIGH', label: 'High', badge: 'bg-orange-50 text-orange-700', icon: 'text-orange-500' },
  { value: 'CRITICAL', label: 'Critical', badge: 'bg-red-50 text-red-700', icon: 'text-red-600' },
];

export const ISSUE_TYPES = [
  { value: 'TASK', label: 'Task', badge: 'bg-sky-50 text-sky-700' },
  { value: 'BUG', label: 'Bug', badge: 'bg-red-50 text-red-700' },
  { value: 'STORY', label: 'Story', badge: 'bg-emerald-50 text-emerald-700' },
];

export const PROJECT_STATUSES = [
  { value: 'ACTIVE', label: 'Active', badge: 'bg-emerald-50 text-emerald-700' },
  { value: 'PENDING', label: 'Pending', badge: 'bg-slate-100 text-slate-700' },
  { value: 'ON_HOLD', label: 'On Hold', badge: 'bg-amber-50 text-amber-700' },
  { value: 'COMPLETED', label: 'Completed', badge: 'bg-blue-50 text-blue-700' },
];

export const ROLE_OPTIONS = [
  { value: 'ADMIN', label: 'Admin', badge: 'bg-violet-50 text-violet-700' },
  { value: 'MANAGER', label: 'Manager', badge: 'bg-indigo-50 text-indigo-700' },
  { value: 'MEMBER', label: 'Member', badge: 'bg-slate-100 text-slate-700' },
];

/** Looks up an option by value; falls back to a neutral entry. */
export const findOption = (options, value) =>
  options.find((o) => o.value === value) ?? {
    value,
    label: value ?? '—',
    badge: 'bg-slate-100 text-slate-700',
  };

/** Must match COMMENT_EDIT_WINDOW_MINUTES on the backend (the server has the final say). */
export const COMMENT_EDIT_WINDOW_MS = 20 * 60 * 1000;

/** Cards loaded per board column on first load and on each scroll step. */
export const BOARD_PAGE_SIZE = 20;

export const DEFAULT_PAGE_SIZE = 20;
