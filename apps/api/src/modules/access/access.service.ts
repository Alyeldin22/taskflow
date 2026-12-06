import { WORKSPACE_ROLE_RANK, type WorkspaceRole } from '@taskflow/shared';
import { AppError } from '../../core/errors.js';
import type { MembershipRepository } from '../workspaces/membership.repository.js';

/**
 * Single source of truth for authorization.
 *
 * Every feature service asks this service "is user X at least role R in workspace W?"
 * before touching data. Non-members get 404 (not 403) so the API does not reveal
 * which workspace ids exist.
 */
export class AccessService {
  constructor(private readonly memberships: MembershipRepository) {}

  async requireRole(
    userId: string,
    workspaceId: string,
    minimum: WorkspaceRole = 'MEMBER',
  ): Promise<WorkspaceRole> {
    const membership = await this.memberships.find(userId, workspaceId);
    if (!membership) throw AppError.notFound('Workspace');

    if (!AccessService.hasAtLeast(membership.role, minimum)) {
      throw AppError.forbidden(`This action requires the ${minimum} role`);
    }
    return membership.role;
  }

  static hasAtLeast(role: WorkspaceRole, minimum: WorkspaceRole): boolean {
    return WORKSPACE_ROLE_RANK[role] >= WORKSPACE_ROLE_RANK[minimum];
  }
}
