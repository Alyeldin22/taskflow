import { Router } from 'express';
import type { CommentController } from './comment.controller.js';

/** /tasks/:taskId/comments */
export function createTaskCommentsRouter(controller: CommentController) {
  const router = Router({ mergeParams: true });
  router.get('/', controller.list);
  router.post('/', controller.create);
  return router;
}

/** /comments/:commentId */
export function createCommentRouter(controller: CommentController) {
  const router = Router();
  router.delete('/:commentId', controller.remove);
  return router;
}
