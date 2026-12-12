import { z } from 'zod';
import { PROJECT_STATUSES } from '../../utils/constants';

// Same rules as the backend validators (project.validator.js).

const statusValues = PROJECT_STATUSES.map((s) => s.value);

const name = z
  .string()
  .trim()
  .min(3, 'Name must be at least 3 characters')
  .max(100, 'Name must be at most 100 characters');

const description = z.string().trim().max(2000, 'Description must be at most 2000 characters');

const status = z.enum(statusValues, { error: 'Choose a status' });

export const createProjectSchema = z.object({
  name,
  key: z
    .string()
    .trim()
    .min(1, 'Key is required')
    .regex(/^[A-Za-z]{2,10}$/, 'Key must be 2–10 letters (A–Z), no numbers or spaces')
    .transform((value) => value.toUpperCase()),
  description,
  status,
});

export const editProjectSchema = z.object({ name, description, status });

export const DESCRIPTION_MAX = 2000;
