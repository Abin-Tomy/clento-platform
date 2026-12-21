import { Body, Controller, Get, HttpStatus, Module, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsUUID, Min, ValidateNested } from 'class-validator';
import { Logger } from 'nestjs-pino';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { Public } from '../src/common/auth/decorators.js';
import { ApiError } from '../src/common/errors/api-error.js';
import { INTERNAL_ERROR_MESSAGE } from '../src/common/errors/to-error-response.js';
import { configureApp } from '../src/common/http/configure-app.js';
import { RouteGroup } from '../src/common/http/route-groups.js';
import { CacheRedis, QueueRedis } from '../src/common/redis/redis.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { fakeDependencies, useTestEnv } from './env.js';

class LineDto {
  @IsInt()
  @Min(1)
  quantity: number;
}

class OrderDto {
  @IsUUID()
  customerId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LineDto)
  lines: LineDto[];
}

/** Routes that exist only in this test, to exercise the shared behaviour. */
@Public()
@Controller(`${RouteGroup.Admin}/e2e`)
class E2eController {
  @Post('orders')
  create(@Body() body: OrderDto) {
    return { lines: body.lines.length };
  }

  @Get('total')
  total() {
    return { totalPaise: 250_000_000_000n, count: 3n };
  }

  @Get('too-big')
  tooBig() {
    return { value: 2n ** 60n };
  }

  @Get('crash')
  crash(): never {
    throw new Error('relation "secret_table" does not exist');
  }

  @Get('conflict')
  conflict(): never {
    throw new ApiError(HttpStatus.CONFLICT, 'STOCK_UNAVAILABLE', 'Only 4 units are available.');
  }
}

@Module({ imports: [AppModule], controllers: [E2eController] })
class E2eModule {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('HTTP API', () => {
  let app: NestExpressApplication;
  const deps = fakeDependencies();

  beforeAll(async () => {
    useTestEnv();
    const moduleRef = await Test.createTestingModule({ imports: [E2eModule] })
      .overrideProvider(PrismaService)
      .useValue(deps.prisma)
      .overrideProvider(CacheRedis)
      .useValue(deps.cache)
      .overrideProvider(QueueRedis)
      .useValue(deps.queue)
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true });
    app.useLogger(app.get(Logger));
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('GET /health answers without touching any dependency', async () => {
    deps.state.postgres = false;
    const res = await http().get('/health').expect(200);
    deps.state.postgres = true;
    expect(res.body).toEqual({ status: 'ok' });
    expect(res.headers['x-request-id']).toMatch(UUID);
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('GET /health/ready reports each dependency', async () => {
    const res = await http().get('/health/ready').expect(200);
    expect(res.body).toEqual({
      status: 'ok',
      checks: { postgres: 'up', cacheRedis: 'up', queueRedis: 'up' },
    });
  });

  it('GET /health/ready is 503 with the error shape when one is down', async () => {
    deps.state.queueRedis = false;
    const res = await http()
      .get('/health/ready')
      .set('X-Request-Id', 'deploy-check-0001')
      .expect(503);
    deps.state.queueRedis = true;
    expect(res.body).toEqual({
      error: {
        code: 'NOT_READY',
        message: 'Not ready. Down: queueRedis.',
        requestId: 'deploy-check-0001',
      },
    });
    expect(res.headers['x-request-id']).toBe('deploy-check-0001');
  });

  it('keeps an acceptable incoming X-Request-Id and replaces an unsafe one', async () => {
    const kept = await http().get('/health').set('X-Request-Id', 'ticket-48213-abc');
    expect(kept.headers['x-request-id']).toBe('ticket-48213-abc');
    const replaced = await http().get('/health').set('X-Request-Id', 'bad id with spaces');
    expect(replaced.headers['x-request-id']).toMatch(UUID);
  });

  it('answers an unknown route with the error shape', async () => {
    const res = await http().get('/v1/admin/nothing-here').expect(404);
    expect(res.body.error).toMatchObject({
      code: 'NOT_FOUND',
      requestId: res.headers['x-request-id'],
    });
  });

  it('answers malformed JSON with the error shape and a request id', async () => {
    const res = await http()
      .post(`/${RouteGroup.Admin}/e2e/orders`)
      .set('Content-Type', 'application/json')
      .send('{"customerId": ')
      .expect(400);
    expect(res.headers['x-request-id']).toMatch(UUID);
    expect(res.body).toEqual({
      error: {
        code: 'BAD_REQUEST',
        message: 'The request body is not valid JSON.',
        requestId: res.headers['x-request-id'],
      },
    });
  });

  it('answers an oversized body with the error shape', async () => {
    const res = await http()
      .post(`/${RouteGroup.Admin}/e2e/orders`)
      .send({ customerId: 'x'.repeat(200_000), lines: [] })
      .expect(413);
    expect(res.body.error).toEqual({
      code: 'PAYLOAD_TOO_LARGE',
      message: 'The request body is too large.',
      requestId: res.headers['x-request-id'],
    });
  });

  it('answers validation failures with one entry per field', async () => {
    const res = await http()
      .post(`/${RouteGroup.Admin}/e2e/orders`)
      .send({ customerId: 'not-a-uuid', lines: [{ quantity: 2 }, { quantity: 0 }], extra: true })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
    expect(res.body.error.fields).toEqual(
      expect.arrayContaining([
        { field: 'customerId', message: expect.any(String) },
        { field: 'lines[1].quantity', message: expect.any(String) },
        { field: 'extra', message: expect.any(String) },
      ]),
    );
  });

  it('accepts a valid body', async () => {
    const res = await http()
      .post(`/${RouteGroup.Admin}/e2e/orders`)
      .send({ customerId: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed', lines: [{ quantity: 2 }] })
      .expect(201);
    expect(res.body).toEqual({ lines: 1 });
  });

  it('sends bigint values as whole JSON numbers', async () => {
    const res = await http().get(`/${RouteGroup.Admin}/e2e/total`).expect(200);
    expect(res.text).toBe('{"totalPaise":250000000000,"count":3}');
  });

  it('refuses to send a bigint it cannot represent exactly', async () => {
    const res = await http().get(`/${RouteGroup.Admin}/e2e/too-big`).expect(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
  });

  it('hides the details of an unexpected error', async () => {
    const res = await http().get(`/${RouteGroup.Admin}/e2e/crash`).expect(500);
    expect(res.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: INTERNAL_ERROR_MESSAGE,
        requestId: res.headers['x-request-id'],
      },
    });
    expect(res.text).not.toContain('secret_table');
  });

  it('passes an ApiError through unchanged', async () => {
    const res = await http().get(`/${RouteGroup.Admin}/e2e/conflict`).expect(409);
    expect(res.body.error).toMatchObject({
      code: 'STOCK_UNAVAILABLE',
      message: 'Only 4 units are available.',
    });
  });
});
