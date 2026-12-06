import type { Membership, PrismaClient, User, WorkspaceRole } from '@prisma/client';
import { userSummarySelect } from '../users/user.mapper.js';

export type MembershipWithUser = Membership & {
  user: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl'>;
};

export class MembershipRepository {
  constructor(private readonly db: PrismaClient) {}

  find(userId: string, workspaceId: string): Promise<Membership | null> {
    return this.db.membership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
    });
  }

  listByWorkspace(workspaceId: string): Promise<MembershipWithUser[]> {
    return this.db.membership.findMany({
      where: { workspaceId },
      include: { user: { select: userSummarySelect } },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });
  }

  create(workspaceId: string, userId: string, role: WorkspaceRole): Promise<MembershipWithUser> {
    return this.db.membership.create({
      data: { workspaceId, userId, role },
      include: { user: { select: userSummarySelect } },
    });
  }

  updateRole(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole,
  ): Promise<MembershipWithUser> {
    return this.db.membership.update({
      where: { userId_workspaceId: { userId, workspaceId } },
      data: { role },
      include: { user: { select: userSummarySelect } },
    });
  }

  async delete(workspaceId: string, userId: string): Promise<void> {
    await this.db.membership.delete({
      where: { userId_workspaceId: { userId, workspaceId } },
    });
  }
}
