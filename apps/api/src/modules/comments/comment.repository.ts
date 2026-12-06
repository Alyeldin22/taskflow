import type { Prisma, PrismaClient } from '@prisma/client';
import { userSummarySelect } from '../users/user.mapper.js';

const commentInclude = {
  author: { select: userSummarySelect },
} satisfies Prisma.CommentInclude;

export type CommentWithAuthor = Prisma.CommentGetPayload<{ include: typeof commentInclude }>;

export class CommentRepository {
  constructor(private readonly db: PrismaClient) {}

  listByTask(taskId: string): Promise<CommentWithAuthor[]> {
    return this.db.comment.findMany({
      where: { taskId },
      include: commentInclude,
      orderBy: { createdAt: 'asc' },
    });
  }

  findById(id: string): Promise<CommentWithAuthor | null> {
    return this.db.comment.findUnique({ where: { id }, include: commentInclude });
  }

  create(taskId: string, authorId: string, body: string): Promise<CommentWithAuthor> {
    return this.db.comment.create({
      data: { taskId, authorId, body },
      include: commentInclude,
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.comment.delete({ where: { id } });
  }
}
