import 'reflect-metadata';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './common/http/configure-app.js';
import { buildOpenApiDocument, serializeOpenApi } from './common/openapi/openapi.js';

/**
 * Writes apps/api/openapi.json from the controllers and DTOs: `npm run openapi -w api`.
 * Commit the file with the change that alters it; @clento/api-client is generated from it.
 * `--check` writes nothing and fails if the committed file is out of date (for CI).
 *
 * Needs no database, Redis or apps/api/.env: the settings below are placeholders, and the
 * Prisma and Redis clients connect only on first use, which never comes.
 */
Object.assign(process.env, {
  APP_ENV: 'local',
  LOG_LEVEL: 'silent',
  DATABASE_URL: 'postgresql://openapi:openapi@127.0.0.1:1/openapi',
  CACHE_REDIS_URL: 'redis://127.0.0.1:1',
  QUEUE_REDIS_URL: 'redis://127.0.0.1:2',
  JWT_SECRET: 'local-only-openapi-jwt-secret-000000000000',
  TOKEN_HASH_KEY: 'local-only-openapi-token-hash-key-0000000',
  TOTP_ENCRYPTION_KEY: 'local-only-openapi-totp-key-000000000000',
});

// build/openapi.js (or dist/openapi.js) -> apps/api/openapi.json
const OUTPUT = fileURLToPath(new URL('../openapi.json', import.meta.url));

async function exportOpenApi(check: boolean): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: false });
  configureApp(app);
  const text = serializeOpenApi(buildOpenApiDocument(app));
  await app.close();

  if (!check) {
    writeFileSync(OUTPUT, text);
    console.log(`Wrote ${OUTPUT}`);
    return;
  }

  let committed = '';
  try {
    committed = readFileSync(OUTPUT, 'utf8');
  } catch {
    // Missing counts as out of date.
  }
  if (committed !== text) {
    console.error(
      'apps/api/openapi.json does not match the code. Run `npm run openapi -w api` and commit the result.',
    );
    process.exitCode = 1;
    return;
  }
  console.log('apps/api/openapi.json matches the code.');
}

await exportOpenApi(process.argv.includes('--check'));
