import type { CommentDto, CreateCommentInput } from '@taskflow/shared';
import { AppError } from '../../core/errors.js';
import { AccessService } from '../access/access.service.js';
import type { TaskService } from '../tasks/task.service.js';
import { toUserSummary } from '../users/user.mapper.js';
import type { CommentRepository, CommentWithAuthor } from './comment.repository.js';

function toCommentDto(comment: CommentWithAuthor): CommentDto {
  return {
    id: comment.id,
    taskId: comment.taskId,
    body: comment.body,
    author: toUserSummary(comment.author),
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  };
}

export class CommentService {
  constructor(
    private readonly comments: CommentRepository,
    private readonly tasks: TaskService,
  ) {}

  async list(userId: string, taskId: string): Promise<CommentDto[]> {
    await this.tasks.getAuthorized(userId, taskId);
    const comments = await this.comments.listByTask(taskId);
    return comments.map(toCommentDto);
  }

  async create(userId: string, taskId: string, input: CreateCommentInput): Promise<CommentDto> {
    await this.tasks.getAuthorized(userId, taskId);
    return toCommentDto(await this.comments.create(taskId, userId, input.body));
  }

  /** Authors can delete their own comments; admins can moderate any comment. */
  async delete(userId: string, commentId: string): Promise<void> {
    const comment = await this.comments.findById(commentId);
    if (!comment) throw AppError.notFound('Comment');

    const { role } = await this.tasks.getAuthorized(userId, comment.taskId);
    const canDelete = comment.authorId === userId || AccessService.hasAtLeast(role, 'ADMIN');
    if (!canDelete) throw AppError.forbidden('You can only delete your own comments');

    await this.comments.delete(commentId);
  }
}
