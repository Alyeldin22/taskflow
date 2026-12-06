import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateProjectInput, ProjectDto } from '@taskflow/shared';
import { keys } from '@/lib/query-keys';
import { projectsApi } from './api';

export function useProjects(workspaceId: string | undefined) {
  return useQuery({
    queryKey: keys.workspaces.projects(workspaceId ?? ''),
    queryFn: () => projectsApi.list(workspaceId!),
    enabled: Boolean(workspaceId),
  });
}

export function useProject(projectId: string | undefined) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: keys.projects.detail(projectId ?? ''),
    queryFn: () => projectsApi.get(projectId!),
    enabled: Boolean(projectId),
    // Show the project instantly when we already have it from the workspace list.
    initialData: () => {
      const lists = qc.getQueriesData<ProjectDto[]>({
        queryKey: ['workspaces'],
        predicate: (query) => query.queryKey[2] === 'projects',
      });
      for (const [, list] of lists) {
        const found = list?.find((p) => p.id === projectId);
        if (found) return found;
      }
      return undefined;
    },
  });
}

export function useCreateProject(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => projectsApi.create(workspaceId, input),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: keys.workspaces.projects(workspaceId) }),
        qc.invalidateQueries({ queryKey: keys.workspaces.all, exact: true }),
      ]),
    meta: { successMessage: 'Project created' },
  });
}

export function useDeleteProject(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => projectsApi.remove(projectId),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.workspaces.projects(workspaceId) }),
    meta: { successMessage: 'Project deleted' },
  });
}
