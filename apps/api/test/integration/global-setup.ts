import 'reflect-metadata';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { TestProject } from 'vitest/node';
import { Prisma } from '../../src/generated/prisma/client.js';
import { loadConfig } from '../../src/common/config/config.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

declare module 'vitest' {
  export interface ProvidedContext {
    /** DATABASE_URL with the database name + `_test`, migrated, for tests that write. */
    testDatabaseUrl: string;
  }
}

/**
 * Before the integration tests: makes a separate database next to the local one (clento ->
 * clento_test) and applies the committed migrations to it, so tests that write never touch the
 * data on a developer's machine. Needs `npm run db:up` and apps/api/.env.
 */
export default async function setup(project: TestProject): Promise<void> {
  const base = process.env.DATABASE_URL;
  if (!base)
    throw new Error('DATABASE_URL is required: copy apps/api/.env.example to apps/api/.env');
  const url = new URL(base);
  const name = `${url.pathname.slice(1)}_test`;
  if (!/^[a-z0-9_]+$/.test(name)) throw new Error(`Unexpected test database name: ${name}`);

  const admin = new PrismaService(loadConfig(process.env));
  try {
    const found = await admin.$queryRaw<
      unknown[]
    >`SELECT 1 FROM pg_database WHERE datname = ${name}`.catch((err: unknown) => {
      throw new Error(
        'PostgreSQL is not reachable. Start Docker Desktop, then `npm run db:up` from the repository root.',
        { cause: err },
      );
    });
    if (found.length === 0) {
      // The name is checked above; an identifier cannot be a query parameter.
      await admin.$executeRaw`CREATE DATABASE ${Prisma.raw(`"${name}"`)}`;
    }
  } finally {
    await admin.$disconnect();
  }

  url.pathname = `/${name}`;
  const testDatabaseUrl = url.toString();
  const require = createRequire(import.meta.url);
  const cli = join(dirname(require.resolve('prisma/package.json')), 'build', 'index.js');
  execFileSync(process.execPath, [cli, 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: 'inherit',
  });
  project.provide('testDatabaseUrl', testDatabaseUrl);
}
