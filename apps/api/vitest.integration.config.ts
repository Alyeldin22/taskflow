import { defineConfig } from 'vitest/config';

/**
 * Integration tests run against a real PostgreSQL database.
 *   docker compose up -d db
 *   npm run test:integration -w @taskflow/api
 * The database is truncated between tests, so never point this at real data.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/integration-db/**/*.test.ts'],
    setupFiles: ['tests/integration-db/setup.ts'],
    // One shared database: run files sequentially.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      DATABASE_URL:
        process.env.DATABASE_URL ??
        'postgresql://taskflow:taskflow@localhost:5432/taskflow_test?schema=public',
      JWT_ACCESS_SECRET: 'integration-secret-that-is-longer-than-32-chars',
      JWT_ACCESS_TTL: '15m',
      REFRESH_TOKEN_TTL_DAYS: '7',
      CORS_ORIGINS: 'http://localhost:5173',
    },
  },
});
