import type { CreateProjectInput, ProjectDto, UpdateProjectInput } from '@taskflow/shared';
import { api, unwrap } from '@/lib/api/client';

export const projectsApi = {
  list: (workspaceId: string) =>
    unwrap<ProjectDto[]>(api.get(`/workspaces/${workspaceId}/projects`)),
  get: (id: string) => unwrap<ProjectDto>(api.get(`/projects/${id}`)),
  create: (workspaceId: string, input: CreateProjectInput) =>
    unwrap<ProjectDto>(api.post(`/workspaces/${workspaceId}/projects`, input)),
  update: (id: string, input: UpdateProjectInput) =>
    unwrap<ProjectDto>(api.patch(`/projects/${id}`, input)),
  remove: (id: string) => api.delete(`/projects/${id}`),
};
