import { type DynamicModule, Module } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { LoggerModule } from 'nestjs-pino';
import { APP_CONFIG } from '../config/config.module.js';
import type { AppConfig } from '../config/config.js';
import { pickRequestId } from '../http/request-id.js';

/**
 * JSON logs through pino, for CloudWatch. Inside a request every line carries `requestId`, the
 * same value as the X-Request-Id header and the error body (docs/decisions/0004, rule 11).
 * Secrets in headers are removed before anything is written.
 */
@Module({})
export class LoggingModule {
  /** `process` names the entry point (api or worker) on every line. */
  static forProcess(process: 'api' | 'worker'): DynamicModule {
    return {
      module: LoggingModule,
      imports: [
        LoggerModule.forRootAsync({
          inject: [APP_CONFIG],
          useFactory: (config: AppConfig) => ({
            pinoHttp: {
              level: config.logLevel,
              base: { service: 'clento-api', process, env: config.appEnv },
              // requestIdMiddleware has already set req.id; this is a fallback only.
              genReqId: (req: IncomingMessage) =>
                typeof req.id === 'string' && req.id !== ''
                  ? req.id
                  : pickRequestId(req.headers['x-request-id']),
              customAttributeKeys: { reqId: 'requestId' },
              // Log lines inside a request carry only requestId, not the whole request again.
              quietReqLogger: true,
              autoLogging: {
                ignore: (req: IncomingMessage) =>
                  req.url === '/health' || req.url === '/health/ready',
              },
              customLogLevel: (_req: IncomingMessage, res: ServerResponse, err?: Error) =>
                err !== undefined || res.statusCode >= 500
                  ? 'error'
                  : res.statusCode >= 400
                    ? 'warn'
                    : 'info',
              redact: {
                paths: [
                  'req.headers.authorization',
                  'req.headers.cookie',
                  'req.headers["x-razorpay-signature"]',
                  'res.headers["set-cookie"]',
                ],
                censor: '[removed]',
              },
            },
          }),
        }),
      ],
    };
  }
}
