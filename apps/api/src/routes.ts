import { Router } from 'express';
import type { Container } from './container.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createWorkspaceRouter } from './modules/workspaces/workspace.routes.js';
import {
  createProjectRouter,
  createWorkspaceProjectsRouter,
} from './modules/projects/project.routes.js';
import { createProjectTasksRouter, createTaskRouter } from './modules/tasks/task.routes.js';
import {
  createCommentRouter,
  createTaskCommentsRouter,
} from './modules/comments/comment.routes.js';
import { createMaintenanceRouter } from './modules/maintenance/maintenance.routes.js';

/** Assembles all feature routers under /api/v1. */
export function createApiRouter(c: Container): Router {
  const router = Router();

  router.use('/auth', createAuthRouter(c.controllers.auth, c.requireAuth));

  router.use('/internal', createMaintenanceRouter(c.maintenance, c.cronSecret));

  // Everything below requires a valid access token.
  router.use(c.requireAuth);
  router.use(
    '/workspaces/:workspaceId/projects',
    createWorkspaceProjectsRouter(c.controllers.projects),
  );
  router.use('/workspaces', createWorkspaceRouter(c.controllers.workspaces));
  router.use('/projects/:projectId/tasks', createProjectTasksRouter(c.controllers.tasks));
  router.use('/projects', createProjectRouter(c.controllers.projects));
  router.use('/tasks/:taskId/comments', createTaskCommentsRouter(c.controllers.comments));
  router.use('/tasks', createTaskRouter(c.controllers.tasks));
  router.use('/comments', createCommentRouter(c.controllers.comments));

  return router;
}
