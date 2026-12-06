import { z } from 'zod';
import { WorkspaceRole } from '../enums.js';
import { nonEmptyString } from './common.js';
import { emailSchema } from './auth.js';

export const createWorkspaceSchema = z.object({
  name: nonEmptyString(60),
  description: z.string().trim().max(500).optional(),
});
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = createWorkspaceSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;

/** OWNER is transferred explicitly, never assigned through invites. */
export const assignableRoleSchema = z.enum([WorkspaceRole.ADMIN, WorkspaceRole.MEMBER]);

export const addMemberSchema = z.object({
  email: emailSchema,
  role: assignableRoleSchema.default(WorkspaceRole.MEMBER),
});
export type AddMemberInput = z.infer<typeof addMemberSchema>;

export const updateMemberRoleSchema = z.object({
  role: assignableRoleSchema,
});
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
