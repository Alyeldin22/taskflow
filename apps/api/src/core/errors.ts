import type { ErrorCode } from '@taskflow/shared';

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION_ERROR: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500,
};

/**
 * Operational (expected) error. Anything thrown that is NOT an AppError
 * is treated as a bug and reported as a generic 500.
 */
export class AppError extends Error {
  readonly statusCode: number;

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = STATUS_BY_CODE[code];
  }

  static badRequest(message = 'Bad request') {
    return new AppError('BAD_REQUEST', message);
  }

  static validation(details: Record<string, string[]>, message = 'Validation failed') {
    return new AppError('VALIDATION_ERROR', message, details);
  }

  static unauthorized(message = 'Authentication required') {
    return new AppError('UNAUTHORIZED', message);
  }

  static forbidden(message = 'You do not have permission to perform this action') {
    return new AppError('FORBIDDEN', message);
  }

  static notFound(resource = 'Resource') {
    return new AppError('NOT_FOUND', `${resource} not found`);
  }

  static conflict(message: string) {
    return new AppError('CONFLICT', message);
  }
}
