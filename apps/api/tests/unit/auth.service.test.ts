import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../src/modules/auth/auth.service.js';
import { TokenService } from '../../src/modules/auth/token.service.js';
import {
  aRefreshToken,
  aUser,
  fakeRefreshTokenRepository,
  fakeUserRepository,
} from '../helpers/fakes.js';

vi.mock('../../src/lib/password.js', () => ({
  hashPassword: vi.fn(async (p: string) => `hashed:${p}`),
  verifyPassword: vi.fn(async (p: string, h: string) => h === `hashed:${p}`),
  DUMMY_PASSWORD_HASH: 'dummy',
}));

describe('AuthService', () => {
  let users: ReturnType<typeof fakeUserRepository>;
  let refreshTokens: ReturnType<typeof fakeRefreshTokenRepository>;
  let tokens: TokenService;
  let service: AuthService;

  beforeEach(() => {
    users = fakeUserRepository();
    refreshTokens = fakeRefreshTokenRepository();
    tokens = new TokenService({
      accessSecret: 's'.repeat(40),
      accessTtl: '15m',
      refreshTtlDays: 7,
    });
    service = new AuthService(users, refreshTokens, tokens);
    refreshTokens.create.mockResolvedValue(aRefreshToken());
  });

  describe('register', () => {
    it('creates the user with a hashed password and starts a session', async () => {
      users.findByEmail.mockResolvedValue(null);
      users.create.mockResolvedValue(aUser());

      const result = await service.register({
        name: 'Aly',
        email: 'aly@example.com',
        password: 'Secret123',
      });

      expect(users.create).toHaveBeenCalledWith({
        name: 'Aly',
        email: 'aly@example.com',
        passwordHash: 'hashed:Secret123',
      });
      expect(result.accessToken).toEqual(expect.any(String));
      expect(result.refreshToken).toEqual(expect.any(String));
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('rejects a duplicate email with 409', async () => {
      users.findByEmail.mockResolvedValue(aUser());

      await expect(
        service.register({ name: 'Aly', email: 'aly@example.com', password: 'Secret123' }),
      ).rejects.toMatchObject({ statusCode: 409 });
      expect(users.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('returns the same error for unknown email and wrong password', async () => {
      users.findByEmail.mockResolvedValueOnce(null);
      const unknown = service.login({ email: 'nobody@example.com', password: 'x' });
      await expect(unknown).rejects.toMatchObject({
        statusCode: 401,
        message: 'Invalid email or password',
      });

      users.findByEmail.mockResolvedValueOnce(aUser({ passwordHash: 'hashed:right' }));
      const wrong = service.login({ email: 'aly@example.com', password: 'wrong' });
      await expect(wrong).rejects.toMatchObject({
        statusCode: 401,
        message: 'Invalid email or password',
      });
    });

    it('logs in with valid credentials', async () => {
      users.findByEmail.mockResolvedValue(aUser({ passwordHash: 'hashed:right' }));
      const result = await service.login({ email: 'aly@example.com', password: 'right' });
      expect(result.user.email).toBe('aly@example.com');
    });
  });

  describe('refresh', () => {
    it('rotates the token and keeps the same family', async () => {
      const stored = aRefreshToken({ familyId: 'fam-9' });
      refreshTokens.findByHash.mockResolvedValue(stored);
      refreshTokens.revokeIfActive.mockResolvedValue(true);
      users.findById.mockResolvedValue(aUser());

      const result = await service.refresh('raw-token');

      expect(refreshTokens.findByHash).toHaveBeenCalledWith(tokens.hash('raw-token'));
      expect(refreshTokens.revokeIfActive).toHaveBeenCalledWith(stored.id);
      expect(refreshTokens.create).toHaveBeenCalledWith(
        expect.objectContaining({ familyId: 'fam-9', userId: 'user-1' }),
      );
      expect(result.refreshToken).not.toBe('raw-token');
    });

    it('revokes the whole family when a used token is replayed', async () => {
      refreshTokens.findByHash.mockResolvedValue(
        aRefreshToken({ familyId: 'fam-9', revokedAt: new Date() }),
      );

      await expect(service.refresh('stolen')).rejects.toMatchObject({
        statusCode: 401,
        message: 'Refresh token reuse detected',
      });
      expect(refreshTokens.revokeFamily).toHaveBeenCalledWith('fam-9');
      expect(refreshTokens.create).not.toHaveBeenCalled();
    });

    it('treats a lost race on revocation as reuse', async () => {
      refreshTokens.findByHash.mockResolvedValue(aRefreshToken({ familyId: 'fam-9' }));
      refreshTokens.revokeIfActive.mockResolvedValue(false);

      await expect(service.refresh('raw')).rejects.toMatchObject({ statusCode: 401 });
      expect(refreshTokens.revokeFamily).toHaveBeenCalledWith('fam-9');
    });

    it('rejects expired tokens', async () => {
      refreshTokens.findByHash.mockResolvedValue(
        aRefreshToken({ expiresAt: new Date(Date.now() - 1000) }),
      );
      await expect(service.refresh('raw')).rejects.toMatchObject({
        message: 'Refresh token expired',
      });
    });

    it('rejects a missing cookie', async () => {
      await expect(service.refresh(undefined)).rejects.toMatchObject({ statusCode: 401 });
    });
  });
});
