import type {
  AddMemberInput,
  CreateWorkspaceInput,
  MemberDto,
  UpdateMemberRoleInput,
  UpdateWorkspaceInput,
  WorkspaceDto,
} from '@taskflow/shared';
import { AppError } from '../../core/errors.js';
import { slugify, uniqueSlug } from '../../lib/slug.js';
import type { AccessService } from '../access/access.service.js';
import type { UserRepository } from '../users/user.repository.js';
import type { MembershipRepository } from './membership.repository.js';
import type { WorkspaceRepository } from './workspace.repository.js';
import { toMemberDto, toWorkspaceDto } from './workspace.mapper.js';

export class WorkspaceService {
  constructor(
    private readonly workspaces: WorkspaceRepository,
    private readonly memberships: MembershipRepository,
    private readonly users: UserRepository,
    private readonly access: AccessService,
  ) {}

  async list(userId: string): Promise<WorkspaceDto[]> {
    const rows = await this.workspaces.listForUser(userId);
    return rows.map(({ workspace, role }) => toWorkspaceDto(workspace, role));
  }

  async get(userId: string, workspaceId: string): Promise<WorkspaceDto> {
    const role = await this.access.requireRole(userId, workspaceId);
    const workspace = await this.workspaces.findById(workspaceId);
    if (!workspace) throw AppError.notFound('Workspace');
    return toWorkspaceDto(workspace, role);
  }

  async create(userId: string, input: CreateWorkspaceInput): Promise<WorkspaceDto> {
    const base = slugify(input.name);
    const slug = base && !(await this.workspaces.slugExists(base)) ? base : uniqueSlug(input.name);

    const workspace = await this.workspaces.create({
      name: input.name,
      slug,
      description: input.description,
      ownerId: userId,
    });
    return toWorkspaceDto(workspace, 'OWNER');
  }

  async update(
    userId: string,
    workspaceId: string,
    input: UpdateWorkspaceInput,
  ): Promise<WorkspaceDto> {
    const role = await this.access.requireRole(userId, workspaceId, 'ADMIN');
    const workspace = await this.workspaces.update(workspaceId, input);
    return toWorkspaceDto(workspace, role);
  }

  async delete(userId: string, workspaceId: string): Promise<void> {
    await this.access.requireRole(userId, workspaceId, 'OWNER');
    await this.workspaces.delete(workspaceId);
  }

  // ── Members ──────────────────────────────────────────────────────────────

  async listMembers(userId: string, workspaceId: string): Promise<MemberDto[]> {
    await this.access.requireRole(userId, workspaceId);
    const members = await this.memberships.listByWorkspace(workspaceId);
    return members.map(toMemberDto);
  }

  async addMember(userId: string, workspaceId: string, input: AddMemberInput): Promise<MemberDto> {
    await this.access.requireRole(userId, workspaceId, 'ADMIN');

    const invitee = await this.users.findByEmail(input.email);
    if (!invitee) throw AppError.notFound('No user with this email');

    const existing = await this.memberships.find(invitee.id, workspaceId);
    if (existing) throw AppError.conflict('User is already a member of this workspace');

    return toMemberDto(await this.memberships.create(workspaceId, invitee.id, input.role));
  }

  async updateMemberRole(
    userId: string,
    workspaceId: string,
    targetUserId: string,
    input: UpdateMemberRoleInput,
  ): Promise<MemberDto> {
    await this.access.requireRole(userId, workspaceId, 'OWNER');

    const target = await this.memberships.find(targetUserId, workspaceId);
    if (!target) throw AppError.notFound('Member');
    if (target.role === 'OWNER') throw AppError.badRequest("The owner's role cannot be changed");

    return toMemberDto(await this.memberships.updateRole(workspaceId, targetUserId, input.role));
  }

  /**
   * Admins can remove members; any member can remove themselves (leave).
   * The owner can never be removed — delete the workspace instead.
   */
  async removeMember(userId: string, workspaceId: string, targetUserId: string): Promise<void> {
    const isSelf = userId === targetUserId;
    await this.access.requireRole(userId, workspaceId, isSelf ? 'MEMBER' : 'ADMIN');

    const target = await this.memberships.find(targetUserId, workspaceId);
    if (!target) throw AppError.notFound('Member');
    if (target.role === 'OWNER') {
      throw AppError.badRequest('The workspace owner cannot be removed');
    }

    await this.memberships.delete(workspaceId, targetUserId);
  }
}
