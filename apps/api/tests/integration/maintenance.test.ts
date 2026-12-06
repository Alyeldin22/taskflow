import { Router } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { createMaintenanceRouter } from '../../src/modules/maintenance/maintenance.routes.js';

const SECRET = 'cron-secret-for-tests-1234567890';

function buildApp(secret: string | undefined) {
  const deleteExpiredRefreshTokens = vi.fn().mockResolvedValue(3);
  const router = Router();
  router.use('/internal', createMaintenanceRouter({ deleteExpiredRefreshTokens }, secret));
  return { app: createApp({ apiRouter: router, logRequests: false }), deleteExpiredRefreshTokens };
}

describe('maintenance endpoints', () => {
  it('runs the cleanup with the correct cron secret', async () => {
    const { app, deleteExpiredRefreshTokens } = buildApp(SECRET);
    const res = await request(app)
      .get('/api/v1/internal/cleanup-tokens')
      .set('Authorization', `Bearer ${SECRET}`)
      .expect(200);
    expect(res.body.data).toEqual({ deleted: 3 });
    expect(deleteExpiredRefreshTokens).toHaveBeenCalledOnce();
  });

  it('rejects a missing or wrong secret', async () => {
    const { app, deleteExpiredRefreshTokens } = buildApp(SECRET);
    await request(app).get('/api/v1/internal/cleanup-tokens').expect(401);
    await request(app)
      .get('/api/v1/internal/cleanup-tokens')
      .set('Authorization', 'Bearer wrong')
      .expect(401);
    expect(deleteExpiredRefreshTokens).not.toHaveBeenCalled();
  });

  it('does not exist when no secret is configured', async () => {
    const { app } = buildApp(undefined);
    await request(app).get('/api/v1/internal/cleanup-tokens').expect(404);
  });
});
