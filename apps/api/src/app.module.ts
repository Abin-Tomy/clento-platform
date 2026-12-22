import { Module } from '@nestjs/common';
import { ConfigModule } from './common/config/config.module.js';
import { HealthModule } from './common/health/health.module.js';
import { LoggingModule } from './common/logging/logging.module.js';
import { CacheRedisModule, QueueRedisModule } from './common/redis/redis.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { OutboxModule } from './outbox/outbox.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

/**
 * The HTTP API (main.ts). Imports every module's API side: its controllers and services.
 * Never a queue processor; those go in WorkerModule (docs/decisions/0003, rule 1).
 */
@Module({
  imports: [
    ConfigModule,
    LoggingModule.forProcess('api'),
    PrismaModule,
    CacheRedisModule,
    QueueRedisModule,
    OutboxModule,
    HealthModule,
    // Business modules. AuthModule first: it registers the global AuthGuard.
    AuthModule,
  ],
})
export class AppModule {}
