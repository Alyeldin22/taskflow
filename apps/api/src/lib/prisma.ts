import { PrismaClient } from '@prisma/client';
import { isProduction } from '../config/env.js';

/**
 * Single PrismaClient per process. In development `tsx watch` re-evaluates modules,
 * so the instance is cached on globalThis to avoid exhausting connections.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: isProduction ? ['error'] : ['warn', 'error'],
  });

if (!isProduction) globalForPrisma.prisma = prisma;
