import express, { type Router } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { requestLogger } from './middlewares/request-logger.js';
import { apiLimiter } from './middlewares/rate-limit.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { createDocsRouter } from './docs/docs.routes.js';

export interface AppOptions {
  /** Versioned API router, mounted at /api/v1. */
  apiRouter: Router;
  /** Readiness probe, e.g. a database ping. */
  readinessCheck?: () => Promise<void>;
  /** Disable request logging (useful in tests). */
  logRequests?: boolean;
}

/**
 * Builds the Express application. It has no side effects (no listen, no DB connect),
 * which keeps it easy to test with supertest.
 */
export function createApp({ apiRouter, readinessCheck, logRequests = true }: AppOptions) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security & transport
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      credentials: true,
      exposedHeaders: ['x-request-id'],
    }),
  );
  app.use(compression());

  // Parsing
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  if (logRequests) app.use(requestLogger);

  // Probes (not rate limited)
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });
  app.get('/health/ready', async (_req, res) => {
    try {
      await readinessCheck?.();
      res.json({ status: 'ready' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });

  // API documentation: /api/docs (Swagger UI) and /api/openapi.json
  app.use('/api', createDocsRouter());

  app.use('/api/v1', apiLimiter, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
