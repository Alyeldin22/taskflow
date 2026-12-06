import { timingSafeEqual } from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { AppError } from '../../core/errors.js';
import { ok } from '../../core/http.js';

export interface MaintenanceTasks {
  /** Deletes refresh tokens past their expiry; returns how many were removed. */
  deleteExpiredRefreshTokens: () => Promise<number>;
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Only callers holding CRON_SECRET (Vercel Cron sends it as a Bearer token) may run jobs.
 * Without a configured secret the routes do not exist at all.
 */
function requireCronSecret(secret: string | undefined): RequestHandler {
  return (req, _res, next) => {
    if (!secret) return next(AppError.notFound());
    const header = req.headers.authorization ?? '';
    if (!safeEqual(header, `Bearer ${secret}`)) return next(AppError.unauthorized());
    next();
  };
}

/**
 * /internal/* — scheduled maintenance jobs.
 *
 * Revoked-but-unexpired tokens are deliberately kept: they are what lets reuse detection
 * recognise a replayed token. Once expired they can never be accepted again, so they go.
 */
export function createMaintenanceRouter(tasks: MaintenanceTasks, cronSecret: string | undefined) {
  const router = Router();
  router.use(requireCronSecret(cronSecret));

  router.get('/cleanup-tokens', async (_req, res) => {
    const deleted = await tasks.deleteExpiredRefreshTokens();
    ok(res, { deleted });
  });

  return router;
}
