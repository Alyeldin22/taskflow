import type { User } from '@prisma/client';
import type { LoginInput, RegisterInput, UpdateProfileInput, UserDto } from '@taskflow/shared';
import { AppError } from '../../core/errors.js';
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from '../../lib/password.js';
import type { UserRepository } from '../users/user.repository.js';
import { toUserDto } from '../users/user.mapper.js';
import type { RefreshTokenRepository } from './refresh-token.repository.js';
import type { TokenService } from './token.service.js';

export interface SessionResult {
  user: UserDto;
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterInput, userAgent?: string): Promise<SessionResult> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) throw AppError.conflict('An account with this email already exists');

    const user = await this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
    });

    return this.startSession(user, this.tokens.newFamilyId(), userAgent);
  }

  async login(input: LoginInput, userAgent?: string): Promise<SessionResult> {
    const user = await this.users.findByEmail(input.email);
    const valid = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);

    if (!user || !valid) throw AppError.unauthorized('Invalid email or password');

    return this.startSession(user, this.tokens.newFamilyId(), userAgent);
  }

  /**
   * Refresh-token rotation with reuse detection:
   * each refresh token works exactly once. Presenting an already-used token means it
   * was likely stolen, so the whole token family (that login session) is revoked.
   */
  async refresh(rawToken: string | undefined, userAgent?: string): Promise<SessionResult> {
    if (!rawToken) throw AppError.unauthorized('Missing refresh token');

    const stored = await this.refreshTokens.findByHash(this.tokens.hash(rawToken));
    if (!stored) throw AppError.unauthorized('Invalid refresh token');

    if (stored.revokedAt) {
      await this.refreshTokens.revokeFamily(stored.familyId);
      throw AppError.unauthorized('Refresh token reuse detected');
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      throw AppError.unauthorized('Refresh token expired');
    }

    const revoked = await this.refreshTokens.revokeIfActive(stored.id);
    if (!revoked) {
      // Lost a race with a concurrent refresh using the same token.
      await this.refreshTokens.revokeFamily(stored.familyId);
      throw AppError.unauthorized('Refresh token reuse detected');
    }

    const user = await this.users.findById(stored.userId);
    if (!user) throw AppError.unauthorized('User no longer exists');

    return this.startSession(user, stored.familyId, userAgent);
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const stored = await this.refreshTokens.findByHash(this.tokens.hash(rawToken));
    if (stored) await this.refreshTokens.revokeFamily(stored.familyId);
  }

  async me(userId: string): Promise<UserDto> {
    const user = await this.users.findById(userId);
    if (!user) throw AppError.notFound('User');
    return toUserDto(user);
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserDto> {
    const user = await this.users.update(userId, input);
    return toUserDto(user);
  }

  private async startSession(
    user: User,
    familyId: string,
    userAgent?: string,
  ): Promise<SessionResult> {
    const { token, tokenHash, expiresAt } = this.tokens.generateRefreshToken();
    await this.refreshTokens.create({
      tokenHash,
      familyId,
      userId: user.id,
      expiresAt,
      userAgent: userAgent?.slice(0, 255) ?? null,
    });

    return {
      user: toUserDto(user),
      accessToken: this.tokens.signAccessToken(user.id),
      refreshToken: token,
    };
  }
}
