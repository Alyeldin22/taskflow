import { Router, type RequestHandler } from 'express';
import { authLimiter } from '../../middlewares/rate-limit.js';
import type { AuthController } from './auth.controller.js';

export function createAuthRouter(controller: AuthController, requireAuth: RequestHandler) {
  const router = Router();

  router.post('/register', authLimiter, controller.register);
  router.post('/login', authLimiter, controller.login);
  router.post('/refresh', controller.refresh);
  router.post('/logout', controller.logout);

  router.get('/me', requireAuth, controller.me);
  router.patch('/me', requireAuth, controller.updateMe);

  return router;
}
