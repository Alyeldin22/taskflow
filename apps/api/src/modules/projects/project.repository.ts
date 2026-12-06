import type { Prisma, PrismaClient } from '@prisma/client';

const withTaskCount = {
  _count: { select: { tasks: true } },
} satisfies Prisma.ProjectInclude;

export type ProjectWithCount = Prisma.ProjectGetPayload<{ include: typeof withTaskCount }>;

export class ProjectRepository {
  constructor(private readonly db: PrismaClient) {}

  listByWorkspace(workspaceId: string, includeArchived: boolean): Promise<ProjectWithCount[]> {
    return this.db.project.findMany({
      where: { workspaceId, ...(includeArchived ? {} : { archived: false }) },
      include: withTaskCount,
      orderBy: { createdAt: 'asc' },
    });
  }

  findById(id: string): Promise<ProjectWithCount | null> {
    return this.db.project.findUnique({ where: { id }, include: withTaskCount });
  }

  async keyExists(workspaceId: string, key: string): Promise<boolean> {
    const found = await this.db.project.findUnique({
      where: { workspaceId_key: { workspaceId, key } },
      select: { id: true },
    });
    return found !== null;
  }

  create(data: {
    workspaceId: string;
    name: string;
    key: string;
    description?: string;
    color: string;
  }): Promise<ProjectWithCount> {
    return this.db.project.create({ data, include: withTaskCount });
  }

  update(
    id: string,
    data: { name?: string; description?: string | null; color?: string; archived?: boolean },
  ): Promise<ProjectWithCount> {
    return this.db.project.update({ where: { id }, data, include: withTaskCount });
  }

  async delete(id: string): Promise<void> {
    await this.db.project.delete({ where: { id } });
  }
}
