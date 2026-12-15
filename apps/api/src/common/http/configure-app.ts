import type { NestExpressApplication } from '@nestjs/platform-express';
import { AllExceptionsFilter } from '../errors/all-exceptions.filter.js';
import { createValidationPipe } from '../errors/validation.js';
import { bigintJsonReplacer } from './bigint-json.js';
import { requestIdMiddleware } from './request-id.js';

/**
 * Everything the HTTP app needs before it listens. main.ts and the end-to-end tests both call
 * this, so the tests exercise exactly what production runs.
 */
export function configureApp(app: NestExpressApplication): void {
  // First middleware: every request, even one with a malformed body, gets an id.
  app.use(requestIdMiddleware);

  // Behind the AWS load balancer: take the client address from X-Forwarded-For (one hop).
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.set('json replacer', bigintJsonReplacer);

  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
}
