import { afterAll, beforeEach } from 'vitest';
import { prisma } from '../../src/lib/prisma.js';

/** Wipes every table so each test starts from an empty database. */
beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "comments", "tasks", "projects", "memberships", "workspaces", "refresh_tokens", "users" CASCADE',
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});
