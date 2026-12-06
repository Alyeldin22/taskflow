import type { PrismaClient } from '@prisma/client';

/**
 * Composition root: the only place where concrete implementations are wired together.
 * Services receive their dependencies through constructors, so they can be unit-tested
 * with in-memory fakes and never import Prisma directly.
 */
export function buildContainer(_db: PrismaClient) {
  return {};
}

export type Container = ReturnType<typeof buildContainer>;
