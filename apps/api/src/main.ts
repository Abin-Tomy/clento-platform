import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { APP_CONFIG } from './common/config/config.module.js';
import type { AppConfig } from './common/config/config.js';
import { configureApp } from './common/http/configure-app.js';

/** HTTP entry point: `node dist/main.js`, behind the load balancer (docs/decisions/0003). */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app);

  const config = app.get<AppConfig>(APP_CONFIG);
  await app.listen(config.port);
  app.get(Logger).log(`API listening on port ${config.port}`, 'Bootstrap');
}

await bootstrap();
