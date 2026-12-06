import type { Request, Response } from 'express';
import { createCommentSchema } from '@taskflow/shared';
import { created, currentUserId, noContent, ok, param, validate } from '../../core/http.js';
import type { CommentService } from './comment.service.js';

export class CommentController {
  constructor(private readonly comments: CommentService) {}

  list = async (req: Request, res: Response) => {
    return ok(res, await this.comments.list(currentUserId(req), param(req, 'taskId')));
  };

  create = async (req: Request, res: Response) => {
    const input = validate(createCommentSchema, req.body);
    return created(
      res,
      await this.comments.create(currentUserId(req), param(req, 'taskId'), input),
    );
  };

  remove = async (req: Request, res: Response) => {
    await this.comments.delete(currentUserId(req), param(req, 'commentId'));
    return noContent(res);
  };
}
