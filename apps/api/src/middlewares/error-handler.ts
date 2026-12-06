import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import type { ApiErrorBody } from '@taskflow/shared';
import { AppError } from '../core/errors.js';
import { isProduction } from '../config/env.js';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl}`));
};

/** Translates known infrastructure errors into operational AppErrors. */
function normalize(err: unknown): AppError | null {
  if (err instanceof AppError) return err;

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        return AppError.conflict('A record with the same unique value already exists');
      case 'P2025':
        return AppError.notFound();
      case 'P2003':
        return AppError.badRequest('Referenced record does not exist');
    }
  }

  // body-parser JSON syntax errors
  if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: string }).type === 'entity.parse.failed'
  ) {
    return AppError.badRequest('Malformed JSON body');
  }

  return null;
}

/**
 * Last middleware in the chain. Express 5 forwards rejected promises from async
 * handlers here automatically, so controllers never need try/catch.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const appError = normalize(err);
  const requestId = typeof req.id === 'string' ? req.id : undefined;

  if (!appError) {
    req.log?.error({ err }, 'Unhandled error');
  } else if (appError.statusCode >= 500) {
    req.log?.error({ err }, appError.message);
  }

  const error = appError ?? new AppError('INTERNAL_ERROR', 'Something went wrong');
  const body: ApiErrorBody = {
    success: false,
    error: {
      code: error.code,
      message:
        !appError && !isProduction && err instanceof Error ? err.message : error.message,
      ...(error.details ? { details: error.details } : {}),
      ...(requestId ? { requestId } : {}),
    },
  };

  res.status(error.statusCode).json(body);
};
