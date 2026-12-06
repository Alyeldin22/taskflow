import { Router } from 'express';
import type { ProjectController } from './project.controller.js';

/** /workspaces/:workspaceId/projects — collection routes scoped to a workspace. */
export function createWorkspaceProjectsRouter(controller: ProjectController) {
  const router = Router({ mergeParams: true });
  router.get('/', controller.list);
  router.post('/', controller.create);
  return router;
}

/** /projects/:projectId — item routes; the workspace is resolved from the project. */
export function createProjectRouter(controller: ProjectController) {
  const router = Router();
  router.get('/:projectId', controller.get);
  router.patch('/:projectId', controller.update);
  router.delete('/:projectId', controller.remove);
  return router;
}
