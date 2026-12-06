import type { Prisma, PrismaClient, TaskPriority, TaskStatus } from '@prisma/client';
import { userSummarySelect } from '../users/user.mapper.js';

/** Gap between consecutive positions when appending, leaving room for later inserts. */
export const POSITION_STEP = 1024;

export const taskInclude = {
  assignee: { select: userSummarySelect },
  reporter: { select: userSummarySelect },
  project: { select: { key: true, workspaceId: true } },
  _count: { select: { comments: true } },
} satisfies Prisma.TaskInclude;

export type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  search?: string;
}

export interface CreateTaskData {
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId?: string | null;
  dueDate?: Date | null;
}

export class TaskRepository {
  constructor(private readonly db: PrismaClient) {}

  async list(
    projectId: string,
    filters: TaskFilters,
    pagination: { skip: number; take: number },
  ): Promise<{ items: TaskWithRelations[]; total: number }> {
    const where: Prisma.TaskWhereInput = {
      projectId,
      status: filters.status,
      priority: filters.priority,
      assigneeId: filters.assigneeId,
      ...(filters.search
        ? {
            OR: [
              { title: { contains: filters.search, mode: 'insensitive' } },
              { description: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.db.$transaction([
      this.db.task.findMany({
        where,
        include: taskInclude,
        orderBy: [{ status: 'asc' }, { position: 'asc' }],
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.db.task.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string): Promise<TaskWithRelations | null> {
    return this.db.task.findUnique({ where: { id }, include: taskInclude });
  }

  /**
   * Allocates the next task number from the project counter and appends the task
   * to the bottom of its column — atomically, so concurrent creates never collide.
   */
  create(projectId: string, reporterId: string, data: CreateTaskData): Promise<TaskWithRelations> {
    return this.db.$transaction(async (tx) => {
      const { taskCounter } = await tx.project.update({
        where: { id: projectId },
        data: { taskCounter: { increment: 1 } },
        select: { taskCounter: true },
      });

      const last = await tx.task.findFirst({
        where: { projectId, status: data.status },
        orderBy: { position: 'desc' },
        select: { position: true },
      });

      return tx.task.create({
        data: {
          ...data,
          projectId,
          reporterId,
          number: taskCounter,
          position: (last?.position ?? 0) + POSITION_STEP,
        },
        include: taskInclude,
      });
    });
  }

  update(id: string, data: Prisma.TaskUncheckedUpdateInput): Promise<TaskWithRelations> {
    return this.db.task.update({ where: { id }, data, include: taskInclude });
  }

  async delete(id: string): Promise<void> {
    await this.db.task.delete({ where: { id } });
  }
}
