import type {
  AddMemberInput,
  CreateWorkspaceInput,
  MemberDto,
  UpdateMemberRoleInput,
  UpdateWorkspaceInput,
  WorkspaceDto,
} from '@taskflow/shared';
import { api, unwrap } from '@/lib/api/client';

export const workspacesApi = {
  list: () => unwrap<WorkspaceDto[]>(api.get('/workspaces')),
  get: (id: string) => unwrap<WorkspaceDto>(api.get(`/workspaces/${id}`)),
  create: (input: CreateWorkspaceInput) =>
    unwrap<WorkspaceDto>(api.post('/workspaces', input)),
  update: (id: string, input: UpdateWorkspaceInput) =>
    unwrap<WorkspaceDto>(api.patch(`/workspaces/${id}`, input)),
  remove: (id: string) => api.delete(`/workspaces/${id}`),

  members: (id: string) => unwrap<MemberDto[]>(api.get(`/workspaces/${id}/members`)),
  addMember: (id: string, input: AddMemberInput) =>
    unwrap<MemberDto>(api.post(`/workspaces/${id}/members`, input)),
  updateMemberRole: (id: string, userId: string, input: UpdateMemberRoleInput) =>
    unwrap<MemberDto>(api.patch(`/workspaces/${id}/members/${userId}`, input)),
  removeMember: (id: string, userId: string) =>
    api.delete(`/workspaces/${id}/members/${userId}`),
};
