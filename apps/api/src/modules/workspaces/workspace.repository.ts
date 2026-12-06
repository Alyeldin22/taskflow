import type { Prisma, PrismaClient, Workspace, WorkspaceRole } from '@prisma/client';

const withCounts = {
  _count: { select: { memberships: true, projects: true } },
} satisfies Prisma.WorkspaceInclude;

export type WorkspaceWithCounts = Prisma.WorkspaceGetPayload<{ include: typeof withCounts }>;

export interface WorkspaceForUser {
  workspace: WorkspaceWithCounts;
  role: WorkspaceRole;
}

export class WorkspaceRepository {
  constructor(private readonly db: PrismaClient) {}

  async listForUser(userId: string): Promise<WorkspaceForUser[]> {
    const memberships = await this.db.membership.findMany({
      where: { userId },
      include: { workspace: { include: withCounts } },
      orderBy: { workspace: { name: 'asc' } },
    });
    return memberships.map((m) => ({ workspace: m.workspace, role: m.role }));
  }

  findById(id: string): Promise<WorkspaceWithCounts | null> {
    return this.db.workspace.findUnique({ where: { id }, include: withCounts });
  }

  async slugExists(slug: string): Promise<boolean> {
    const found = await this.db.workspace.findUnique({ where: { slug }, select: { id: true } });
    return found !== null;
  }

  /** Creates the workspace and its OWNER membership in one statement. */
  create(data: {
    name: string;
    slug: string;
    description?: string;
    ownerId: string;
  }): Promise<WorkspaceWithCounts> {
    return this.db.workspace.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description ?? null,
        memberships: { create: { userId: data.ownerId, role: 'OWNER' } },
      },
      include: withCounts,
    });
  }

  update(
    id: string,
    data: { name?: string; description?: string },
  ): Promise<WorkspaceWithCounts> {
    return this.db.workspace.update({ where: { id }, data, include: withCounts });
  }

  async delete(id: string): Promise<Workspace> {
    return this.db.workspace.delete({ where: { id } });
  }
}
