import type { ProjectDto } from '@taskflow/shared';
import type { ProjectWithCount } from './project.repository.js';

export function toProjectDto(project: ProjectWithCount): ProjectDto {
  return {
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    key: project.key,
    description: project.description,
    color: project.color,
    archived: project.archived,
    taskCount: project._count.tasks,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}
