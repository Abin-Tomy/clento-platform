import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/common/config/config.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

// Run with `npm run test:integration -w api` after `npm run db:up`. Uses apps/api/.env.
describe('PostgreSQL (real database)', () => {
  let prisma: PrismaService;

  beforeAll(() => {
    prisma = new PrismaService(loadConfig(process.env));
  });

  afterAll(async () => {
    // prisma is unset when loadConfig threw (for example, no apps/api/.env); show only that error.
    await prisma?.$disconnect();
  });

  it('answers the readiness query used by /health/ready', async () => {
    const rows = await prisma.$queryRaw<{ one: number }[]>`SELECT 1 AS one`;
    expect(rows).toEqual([{ one: 1 }]);
  });

  it('runs in UTC, so stored times are UTC (docs/decisions/0004, rule 6)', async () => {
    const rows = await prisma.$queryRaw<{ TimeZone: string }[]>`SHOW TIME ZONE`;
    expect(rows[0]?.TimeZone).toBe('UTC');
  });

  it('passes values as parameters, never as SQL text', async () => {
    const hostile = "1'; DROP TABLE x; --";
    const rows = await prisma.$queryRaw<{ value: string }[]>`SELECT ${hostile}::text AS value`;
    expect(rows).toEqual([{ value: hostile }]);
  });
});
