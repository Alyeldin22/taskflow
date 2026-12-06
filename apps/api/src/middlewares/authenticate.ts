import type { RequestHandler } from 'express';
import { AppError } from '../core/errors.js';
import type { TokenService } from '../modules/auth/token.service.js';

/** Verifies the Bearer access token and attaches `req.user`. */
export function authenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return next(AppError.unauthorized());
    }

    const { userId } = tokens.verifyAccessToken(header.slice('Bearer '.length).trim());
    req.user = { id: userId };
    next();
  };
}
