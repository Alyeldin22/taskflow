import { rateLimit } from 'express-rate-limit';
import type { ApiErrorBody } from '@taskflow/shared';
import { isTest } from '../config/env.js';

const limitExceeded: ApiErrorBody = {
  success: false,
  error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests, please try again later' },
};

/** Broad protection for the whole API. */
export const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: limitExceeded,
  skip: () => isTest,
});

/** Strict limiter for credential endpoints to slow down brute-force attempts. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: limitExceeded,
  skip: () => isTest,
});
