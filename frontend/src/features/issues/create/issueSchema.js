import { z } from 'zod';
import { ISSUE_PRIORITIES, ISSUE_STATUSES, ISSUE_TYPES } from '../../../utils/constants';
import { todayInputValue } from '../../../utils/format';

// Same rules as the backend validator (issue.validator.js -> createIssue).

const values = (options) => options.map((o) => o.value);

export const createIssueSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(200, 'Title must be at most 200 characters'),
  type: z.enum(values(ISSUE_TYPES), { error: 'Choose a type' }),
  description: z.string().trim().max(5000, 'Description must be at most 5000 characters'),
  priority: z.enum(values(ISSUE_PRIORITIES), { error: 'Choose a priority' }),
  status: z.enum(values(ISSUE_STATUSES), { error: 'Choose a status' }),
  // '' = unassigned
  assigneeId: z.string(),
  // '' = no due date; "YYYY-MM-DD" strings compare correctly as text
  dueDate: z
    .string()
    .refine((value) => !value || value >= todayInputValue(), 'Due date cannot be in the past'),
});

export const createIssueDefaults = (status = 'TODO') => ({
  title: '',
  type: '',
  description: '',
  priority: 'MEDIUM',
  status,
  assigneeId: '',
  dueDate: '',
});

/** Form values -> request body (empty optional values become null). */
export const toCreatePayload = (values) => ({
  title: values.title,
  type: values.type,
  description: values.description,
  priority: values.priority,
  status: values.status,
  assigneeId: values.assigneeId || null,
  dueDate: values.dueDate || null,
});
