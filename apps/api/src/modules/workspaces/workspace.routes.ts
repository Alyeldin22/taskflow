import { Router } from 'express';
import type { WorkspaceController } from './workspace.controller.js';

/** Mounted behind `requireAuth`. */
export function createWorkspaceRouter(controller: WorkspaceController) {
  const router = Router();

  router.get('/', controller.list);
  router.post('/', controller.create);
  router.get('/:workspaceId', controller.get);
  router.patch('/:workspaceId', controller.update);
  router.delete('/:workspaceId', controller.remove);

  router.get('/:workspaceId/members', controller.listMembers);
  router.post('/:workspaceId/members', controller.addMember);
  router.patch('/:workspaceId/members/:userId', controller.updateMemberRole);
  router.delete('/:workspaceId/members/:userId', controller.removeMember);

  return router;
}
