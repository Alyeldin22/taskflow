import type { PrismaClient, RefreshToken } from '@prisma/client';

export interface CreateRefreshTokenData {
  tokenHash: string;
  familyId: string;
  userId: string;
  expiresAt: Date;
  userAgent?: string | null;
}

export class RefreshTokenRepository {
  constructor(private readonly db: PrismaClient) {}

  create(data: CreateRefreshTokenData): Promise<RefreshToken> {
    return this.db.refreshToken.create({ data });
  }

  findByHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.db.refreshToken.findUnique({ where: { tokenHash } });
  }

  /**
   * Atomically revokes a token only if it is still active.
   * Returns false when another request already used it — the caller treats that as reuse.
   */
  async revokeIfActive(id: string): Promise<boolean> {
    const { count } = await this.db.refreshToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return count === 1;
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.db.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async deleteExpired(before = new Date()): Promise<number> {
    const { count } = await this.db.refreshToken.deleteMany({
      where: { expiresAt: { lt: before } },
    });
    return count;
  }
}
