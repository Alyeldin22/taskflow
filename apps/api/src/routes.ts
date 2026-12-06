import { Router } from 'express';
import type { Container } from './container.js';

/** Assembles all feature routers under /api/v1. */
export function createApiRouter(_c: Container): Router {
  const router = Router();
  return router;
}
