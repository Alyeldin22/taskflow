/**
 * Serverless entry point for Vercel.
 *
 * Unlike server.ts there is no listen() and no signal handling: the platform invokes
 * the exported Express app per request and reuses the warm instance (and its Prisma
 * connection) between invocations.
 */
import { createApp } from './app.js';
import { buildContainer } from './container.js';
import { prisma } from './lib/prisma.js';
import { createApiRouter } from './routes.js';

const app = createApp({
  apiRouter: createApiRouter(buildContainer(prisma)),
  readinessCheck: async () => {
    await prisma.$queryRaw`SELECT 1`;
  },
});

export default app;
