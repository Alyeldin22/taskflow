import { Router } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from '../../src/app.js';
import { AppError } from '../../src/core/errors.js';
import { ok, validate } from '../../src/core/http.js';

/** Exercises the HTTP pipeline (middleware, envelopes, error mapping) without a database. */
function buildTestApp(readinessCheck?: () => Promise<void>) {
  const router = Router();
  router.post('/echo', (req, res) => {
    const body = validate(z.object({ name: z.string().min(2) }), req.body);
    ok(res, body);
  });
  router.get('/forbidden', () => {
    throw AppError.forbidden();
  });
  router.get('/crash', async () => {
    throw new Error('boom');
  });
  return createApp({ apiRouter: router, logRequests: false, readinessCheck });
}

describe('HTTP pipeline', () => {
  const app = buildTestApp();

  it('serves the liveness probe', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('reports not ready when the readiness check fails', async () => {
    const res = await request(
      buildTestApp(async () => {
        throw new Error('db down');
      }),
    ).get('/health/ready');
    expect(res.status).toBe(503);
  });

  it('wraps successful responses in the envelope', async () => {
    const res = await request(app).post('/api/v1/echo').send({ name: 'Aly' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { name: 'Aly' } });
  });

  it('returns 422 with field details on validation errors', async () => {
    const res = await request(app).post('/api/v1/echo').send({ name: 'A' });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toHaveProperty('name');
  });

  it('returns 400 on malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/echo')
      .set('content-type', 'application/json')
      .send('{"name":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('maps AppErrors to their status code', async () => {
    const res = await request(app).get('/api/v1/forbidden');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('turns unexpected async errors into 500 (Express 5 promise handling)', async () => {
    const res = await request(app).get('/api/v1/crash');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
  });

  it('returns a 404 envelope for unknown routes', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('sets security headers', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
