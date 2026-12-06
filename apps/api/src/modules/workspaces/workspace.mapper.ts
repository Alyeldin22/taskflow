import type { WorkspaceRole } from '@prisma/client';
import type { MemberDto, WorkspaceDto } from '@taskflow/shared';
import { toUserSummary } from '../users/user.mapper.js';
import type { MembershipWithUser } from './membership.repository.js';
import type { WorkspaceWithCounts } from './workspace.repository.js';

export function toWorkspaceDto(workspace: WorkspaceWithCounts, role: WorkspaceRole): WorkspaceDto {
  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    description: workspace.description,
    role,
    memberCount: workspace._count.memberships,
    projectCount: workspace._count.projects,
    createdAt: workspace.createdAt.toISOString(),
  };
}

export function toMemberDto(membership: MembershipWithUser): MemberDto {
  return {
    user: toUserSummary(membership.user),
    role: membership.role,
    joinedAt: membership.createdAt.toISOString(),
  };
}
