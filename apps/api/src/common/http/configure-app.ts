import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { APP_CONFIG } from '../config/config.module.js';
import type { AppConfig } from '../config/config.js';
import { AllExceptionsFilter } from '../errors/all-exceptions.filter.js';
import { createValidationPipe } from '../errors/validation.js';
import type { NextFunction, Request, Response } from 'express';
import { bigintJsonReplacer } from './bigint-json.js';
import { clientAddressMiddleware } from './client-address.js';
import { requestIdMiddleware } from './request-id.js';

/**
 * Everything the HTTP app needs before it listens. main.ts and the end-to-end tests both call
 * this, so the tests exercise exactly what production runs.
 */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get<AppConfig>(APP_CONFIG);

  // First middleware: every request, even one with a malformed body, gets an id.
  app.use(requestIdMiddleware);

  // Behind the AWS load balancer (and CloudFront): take the client address from X-Forwarded-For,
  // skipping the proxies we run ourselves.
  app.set('trust proxy', config.trustedProxyHops);
  app.use(clientAddressMiddleware(config.dashboardProxySecret));
  app.disable('x-powered-by');

  // Security headers (nosniff, HSTS, no framing, no referrer). The API serves only JSON, so
  // the strictest Content-Security-Policy costs nothing. CORS stays off: the dashboard calls the
  // API from its server, and the mobile apps are not browsers.
  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
      crossOriginResourcePolicy: { policy: 'same-origin' },
    }),
  );
  // API answers are private and change often: no browser or proxy keeps a copy, and a token
  // pair never lands in a cache.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/v1/')) res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.set('json replacer', bigintJsonReplacer);

  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
}
