import type { TaskDto } from '@taskflow/shared';
import { toUserSummary } from '../users/user.mapper.js';
import type { TaskWithRelations } from './task.repository.js';

export function toTaskDto(task: TaskWithRelations): TaskDto {
  return {
    id: task.id,
    projectId: task.projectId,
    identifier: `${task.project.key}-${task.number}`,
    number: task.number,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    position: task.position,
    dueDate: task.dueDate?.toISOString() ?? null,
    assignee: task.assignee ? toUserSummary(task.assignee) : null,
    reporter: toUserSummary(task.reporter),
    commentCount: task._count.comments,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
