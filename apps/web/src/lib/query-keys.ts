import type { ListTasksQuery } from '@taskflow/shared';

/**
 * Query key factory. Hierarchical keys make targeted invalidation easy:
 * invalidating `keys.workspaces.all` refreshes every workspace query.
 */
export const keys = {
  me: ['me'] as const,
  workspaces: {
    all: ['workspaces'] as const,
    detail: (id: string) => ['workspaces', id] as const,
    members: (id: string) => ['workspaces', id, 'members'] as const,
    projects: (id: string) => ['workspaces', id, 'projects'] as const,
  },
  projects: {
    detail: (id: string) => ['projects', id] as const,
  },
  tasks: {
    all: (projectId: string) => ['projects', projectId, 'tasks'] as const,
    list: (projectId: string, filters: Partial<ListTasksQuery>) =>
      ['projects', projectId, 'tasks', filters] as const,
    detail: (taskId: string) => ['tasks', taskId] as const,
    comments: (taskId: string) => ['tasks', taskId, 'comments'] as const,
  },
};
