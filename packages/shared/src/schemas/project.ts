import { z } from 'zod';
import { nonEmptyString } from './common.js';

export const projectKeySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z0-9]{1,9}$/, 'Key must be 2-10 letters/digits and start with a letter');

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value like #6366f1');

export const createProjectSchema = z.object({
  name: nonEmptyString(80),
  key: projectKeySchema,
  description: z.string().trim().max(1000).optional(),
  color: hexColorSchema.default('#6366f1'),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z
  .object({
    name: nonEmptyString(80),
    description: z.string().trim().max(1000).nullable(),
    color: hexColorSchema,
    archived: z.boolean(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
