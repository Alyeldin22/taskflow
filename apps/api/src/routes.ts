import { Router } from 'express';
import type { Container } from './container.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createWorkspaceRouter } from './modules/workspaces/workspace.routes.js';
import {
  createProjectRouter,
  createWorkspaceProjectsRouter,
} from './modules/projects/project.routes.js';

/** Assembles all feature routers under /api/v1. */
export function createApiRouter(c: Container): Router {
  const router = Router();

  router.use('/auth', createAuthRouter(c.controllers.auth, c.requireAuth));

  // Everything below requires a valid access token.
  router.use(c.requireAuth);
  router.use(
    '/workspaces/:workspaceId/projects',
    createWorkspaceProjectsRouter(c.controllers.projects),
  );
  router.use('/workspaces', createWorkspaceRouter(c.controllers.workspaces));
  router.use('/projects', createProjectRouter(c.controllers.projects));

  return router;
}
