import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { OpenAPIObject } from '@nestjs/swagger';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/http/configure-app.js';
import { buildOpenApiDocument, operationId } from '../src/common/openapi/openapi.js';
import { CacheRedis, QueueRedis } from '../src/common/redis/redis.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { fakeDependencies, useTestEnv } from './env.js';

const METHODS = ['get', 'put', 'post', 'delete', 'patch', 'options', 'head'] as const;

describe('OpenAPI document', () => {
  let app: NestExpressApplication;
  let document: OpenAPIObject;

  beforeAll(async () => {
    useTestEnv();
    const deps = fakeDependencies();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(deps.prisma)
      .overrideProvider(CacheRedis)
      .useValue(deps.cache)
      .overrideProvider(QueueRedis)
      .useValue(deps.queue)
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    configureApp(app);
    document = buildOpenApiDocument(app);
  });

  afterAll(async () => {
    await app.close();
  });

  const operations = () =>
    Object.entries(document.paths).flatMap(([path, item]) =>
      METHODS.flatMap((method) => {
        const operation = item[method];
        return operation ? [{ path, method, operation }] : [];
      }),
    );

  it('names operations after the controller and method', () => {
    expect(operationId('HealthController', 'ready')).toBe('healthReady');
    expect(operationId('AdminBookingsController', 'list')).toBe('adminBookingsList');
  });

  it('describes the health routes', () => {
    expect(document.paths['/health']?.get?.operationId).toBe('healthLive');
    expect(document.paths['/health/ready']?.get?.responses['503']).toBeDefined();
  });

  it('has the shared error shape', () => {
    expect(document.components?.schemas?.ErrorBody).toBeDefined();
    expect(document.components?.schemas?.ErrorDetail).toBeDefined();
    expect(document.components?.schemas?.FieldError).toBeDefined();
  });

  it('documents a 500 with the error shape on every route', () => {
    for (const { operation } of operations()) {
      expect(operation.responses['500']).toMatchObject({
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorBody' } } },
      });
    }
  });

  // Two controllers with the same class name would give the generated client two functions
  // with one name. Name controllers by group: AdminBookingsController, CustomerBookingsController.
  it('gives every operation its own id', () => {
    const ids = operations().map(({ operation }) => operation.operationId);
    expect(ids.every((id) => typeof id === 'string' && id !== '')).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('puts every route under a route group, except the health checks', () => {
    for (const { path } of operations()) {
      expect(path).toMatch(/^\/(v1\/(admin|customer|staff)\/|health(\/|$))/);
    }
  });
});
