import { createServer } from 'node:http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { createApp } from './app.js';
import { buildContainer } from './container.js';
import { createApiRouter } from './routes.js';

async function main() {
  await prisma.$connect();

  const container = buildContainer(prisma);
  const app = createApp({
    apiRouter: createApiRouter(container),
    readinessCheck: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
  });

  // Long-running mode (Docker/VM): clean up expired refresh tokens every 6 hours.
  // On Vercel the same job runs through Vercel Cron instead (see vercel.json).
  const cleanup = setInterval(
    () => {
      container.maintenance
        .deleteExpiredRefreshTokens()
        .then((deleted) => logger.info({ deleted }, 'Expired refresh tokens removed'))
        .catch((err: unknown) => logger.error({ err }, 'Token cleanup failed'));
    },
    6 * 60 * 60 * 1000,
  );
  cleanup.unref();

  const server = createServer(app);
  server.listen(env.PORT, () => {
    logger.info(`🚀 API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  // Graceful shutdown: stop accepting connections, finish in-flight requests, close DB.
  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received, shutting down gracefully`);

    const forceExit = setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000);
    forceExit.unref();

    clearInterval(cleanup);
    server.close(async (err) => {
      await prisma.$disconnect();
      if (err) {
        logger.error({ err }, 'Error while closing server');
        process.exit(1);
      }
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (reason) => {
  logger.fatal({ reason }, 'Unhandled promise rejection');
  process.exit(1);
});

main().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
