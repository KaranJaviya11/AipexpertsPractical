import { z } from 'zod';

// Same rules as the backend issue validator.

export const titleSchema = z.object({
  value: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(200, 'Title must be at most 200 characters'),
});

export const descriptionSchema = z.object({
  value: z.string().trim().max(5000, 'Description must be at most 5000 characters'),
});

export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 5000;
