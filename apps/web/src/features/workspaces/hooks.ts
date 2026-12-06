import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  WORKSPACE_ROLE_RANK,
  type AddMemberInput,
  type CreateWorkspaceInput,
  type UpdateMemberRoleInput,
  type WorkspaceRole,
} from '@taskflow/shared';
import { keys } from '@/lib/query-keys';
import { workspacesApi } from './api';

export function useWorkspaces() {
  return useQuery({ queryKey: keys.workspaces.all, queryFn: workspacesApi.list });
}

export function useWorkspace(id: string | undefined) {
  return useQuery({
    queryKey: keys.workspaces.detail(id ?? ''),
    queryFn: () => workspacesApi.get(id!),
    enabled: Boolean(id),
  });
}

/** Permission helper so components read like the business rule, not a rank comparison. */
export function useCan(role: WorkspaceRole | undefined) {
  return {
    manageProjects: role ? WORKSPACE_ROLE_RANK[role] >= WORKSPACE_ROLE_RANK.ADMIN : false,
    manageMembers: role ? WORKSPACE_ROLE_RANK[role] >= WORKSPACE_ROLE_RANK.ADMIN : false,
    changeRoles: role === 'OWNER',
    deleteWorkspace: role === 'OWNER',
  };
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkspaceInput) => workspacesApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.workspaces.all }),
    meta: { successMessage: 'Workspace created' },
  });
}

export function useDeleteWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => workspacesApi.remove(id),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: keys.workspaces.detail(id) });
      return qc.invalidateQueries({ queryKey: keys.workspaces.all, exact: true });
    },
    meta: { successMessage: 'Workspace deleted' },
  });
}

// ── Members ──────────────────────────────────────────────────────────────────

export function useMembers(workspaceId: string) {
  return useQuery({
    queryKey: keys.workspaces.members(workspaceId),
    queryFn: () => workspacesApi.members(workspaceId),
  });
}

function useInvalidateMembers(workspaceId: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: keys.workspaces.members(workspaceId) }),
      qc.invalidateQueries({ queryKey: keys.workspaces.all, exact: true }),
    ]);
}

export function useAddMember(workspaceId: string) {
  const invalidate = useInvalidateMembers(workspaceId);
  return useMutation({
    mutationFn: (input: AddMemberInput) => workspacesApi.addMember(workspaceId, input),
    onSuccess: invalidate,
    meta: { successMessage: 'Member added' },
  });
}

export function useUpdateMemberRole(workspaceId: string) {
  const invalidate = useInvalidateMembers(workspaceId);
  return useMutation({
    mutationFn: ({ userId, ...input }: UpdateMemberRoleInput & { userId: string }) =>
      workspacesApi.updateMemberRole(workspaceId, userId, input),
    onSuccess: invalidate,
    meta: { successMessage: 'Role updated' },
  });
}

export function useRemoveMember(workspaceId: string) {
  const invalidate = useInvalidateMembers(workspaceId);
  return useMutation({
    mutationFn: (userId: string) => workspacesApi.removeMember(workspaceId, userId),
    onSuccess: invalidate,
    meta: { successMessage: 'Member removed' },
  });
}
