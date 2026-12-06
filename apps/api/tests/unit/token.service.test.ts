import { describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import { TokenService } from '../../src/modules/auth/token.service.js';
import { AppError } from '../../src/core/errors.js';

const secret = 'x'.repeat(40);
const service = new TokenService({ accessSecret: secret, accessTtl: '15m', refreshTtlDays: 7 });

describe('TokenService', () => {
  it('signs and verifies an access token round-trip', () => {
    const token = service.signAccessToken('user-123');
    expect(service.verifyAccessToken(token)).toEqual({ userId: 'user-123' });
  });

  it('rejects a token signed with another secret', () => {
    const forged = jwt.sign({ sub: 'user-123', type: 'access' }, 'y'.repeat(40));
    expect(() => service.verifyAccessToken(forged)).toThrow(AppError);
  });

  it('rejects an expired token with a clear message', () => {
    const expired = jwt.sign({ sub: 'user-123', type: 'access' }, secret, { expiresIn: -10 });
    expect(() => service.verifyAccessToken(expired)).toThrow('Access token expired');
  });

  it('rejects tokens of the wrong type', () => {
    const wrongType = jwt.sign({ sub: 'user-123', type: 'refresh' }, secret);
    expect(() => service.verifyAccessToken(wrongType)).toThrow('Invalid access token');
  });

  it('generates unique refresh tokens and stores only their hash', () => {
    const a = service.generateRefreshToken();
    const b = service.generateRefreshToken();

    expect(a.token).not.toBe(b.token);
    expect(a.tokenHash).toBe(service.hash(a.token));
    expect(a.tokenHash).not.toContain(a.token);
    expect(a.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });
});
