import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 no longer reads .env by itself. Load apps/api/.env when it exists (local machines);
// in CI and on AWS the variables come from the environment.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema',
  migrations: { path: 'prisma/migrations' },
  // Left undefined when DATABASE_URL is not set, so `prisma generate` and `prisma validate`
  // work without a database. Commands that need one (migrate) fail with a clear message.
  datasource: { url: process.env.DATABASE_URL },
});
