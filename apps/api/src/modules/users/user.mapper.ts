import type { User } from '@prisma/client';
import type { UserDto, UserSummaryDto } from '@taskflow/shared';

/** Never leak passwordHash: every user leaving the API goes through these mappers. */
export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toUserSummary(
  user: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl'>,
): UserSummaryDto {
  return { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl };
}

/** Prisma `select` matching UserSummaryDto, for use in nested includes. */
export const userSummarySelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
} as const;
