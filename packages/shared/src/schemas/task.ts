import { z } from 'zod';
import { TaskPriority, TaskStatus } from '../enums.js';
import { idSchema, nonEmptyString, paginationQuerySchema } from './common.js';

const statusSchema = z.enum(TaskStatus);
const prioritySchema = z.enum(TaskPriority);

export const createTaskSchema = z.object({
  title: nonEmptyString(200),
  description: z.string().trim().max(10_000).optional(),
  status: statusSchema.default(TaskStatus.TODO),
  priority: prioritySchema.default(TaskPriority.MEDIUM),
  assigneeId: idSchema.nullable().optional(),
  dueDate: z.coerce.date().nullable().optional(),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z
  .object({
    title: nonEmptyString(200),
    description: z.string().trim().max(10_000).nullable(),
    priority: prioritySchema,
    assigneeId: idSchema.nullable(),
    dueDate: z.coerce.date().nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

/**
 * Moving a task on the board. `position` is a fractional index:
 * the client sends the midpoint between its new neighbours, so a move is a single-row update.
 */
export const moveTaskSchema = z.object({
  status: statusSchema,
  position: z.number(),
});
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;

export const listTasksQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(500).default(200),
  status: statusSchema.optional(),
  priority: prioritySchema.optional(),
  assigneeId: idSchema.optional(),
  search: z.string().trim().max(100).optional(),
});
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

export const createCommentSchema = z.object({
  body: nonEmptyString(5_000),
});
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
