import { z } from 'zod';

export const idSchema = z.uuid({ message: 'Invalid id' });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Trims and rejects whitespace-only strings. */
export const nonEmptyString = (max: number) =>
  z.string().trim().min(1, 'This field is required').max(max, `Must be at most ${max} characters`);
