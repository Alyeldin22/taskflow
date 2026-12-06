import { Router } from 'express';
import type { TaskController } from './task.controller.js';

/** /projects/:projectId/tasks */
export function createProjectTasksRouter(controller: TaskController) {
  const router = Router({ mergeParams: true });
  router.get('/', controller.list);
  router.post('/', controller.create);
  return router;
}

/** /tasks/:taskId */
export function createTaskRouter(controller: TaskController) {
  const router = Router();
  router.get('/:taskId', controller.get);
  router.patch('/:taskId', controller.update);
  router.patch('/:taskId/move', controller.move);
  router.delete('/:taskId', controller.remove);
  return router;
}
