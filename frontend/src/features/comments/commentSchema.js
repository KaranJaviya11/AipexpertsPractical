import { z } from 'zod';

/** Same rules as the backend comment validator: 1–2000 characters after trimming. */
export const COMMENT_MAX = 2000;

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(COMMENT_MAX, `Comment must be at most ${COMMENT_MAX} characters`),
});
