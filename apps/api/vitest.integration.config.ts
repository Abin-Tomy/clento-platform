import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Workers inherit these, so the tests read DATABASE_URL from apps/api/.env.
if (existsSync('.env')) process.loadEnvFile('.env');

// Tests against a real PostgreSQL (every raw SQL query has one, docs/decisions/0001).
// Needs the local services (`npm run db:up` from the repository root) and apps/api/.env.
export default defineConfig({
  test: {
    include: ['test/integration/**/*.spec.ts'],
    setupFiles: ['reflect-metadata'],
    environment: 'node',
    fileParallelism: false,
  },
});
