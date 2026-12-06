import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AppError } from '../../core/errors.js';

export interface TokenServiceConfig {
  accessSecret: string;
  accessTtl: string;
  refreshTtlDays: number;
}

interface AccessTokenPayload {
  sub: string;
  type: 'access';
}

/**
 * Access tokens: short-lived JWTs sent as Bearer tokens, kept in memory by the client.
 * Refresh tokens: opaque random strings in an httpOnly cookie; only their SHA-256 hash is stored.
 */
export class TokenService {
  constructor(private readonly config: TokenServiceConfig) {}

  signAccessToken(userId: string): string {
    const payload: AccessTokenPayload = { sub: userId, type: 'access' };
    return jwt.sign(payload, this.config.accessSecret, {
      expiresIn: this.config.accessTtl as jwt.SignOptions['expiresIn'],
      algorithm: 'HS256',
    });
  }

  verifyAccessToken(token: string): { userId: string } {
    try {
      const decoded = jwt.verify(token, this.config.accessSecret, { algorithms: ['HS256'] });
      if (
        typeof decoded === 'string' ||
        decoded.type !== 'access' ||
        typeof decoded.sub !== 'string'
      ) {
        throw AppError.unauthorized('Invalid access token');
      }
      return { userId: decoded.sub };
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (err instanceof jwt.TokenExpiredError) throw AppError.unauthorized('Access token expired');
      throw AppError.unauthorized('Invalid access token');
    }
  }

  generateRefreshToken(): { token: string; tokenHash: string; expiresAt: Date } {
    const token = randomBytes(48).toString('base64url');
    const expiresAt = new Date(Date.now() + this.config.refreshTtlDays * 24 * 60 * 60 * 1000);
    return { token, tokenHash: this.hash(token), expiresAt };
  }

  newFamilyId(): string {
    return randomUUID();
  }

  hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  get refreshTtlMs(): number {
    return this.config.refreshTtlDays * 24 * 60 * 60 * 1000;
  }
}
