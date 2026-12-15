import { Module } from '@nestjs/common';
import { ConfigModule } from './common/config/config.module.js';
import { WorkerHeartbeat } from './common/health/worker-heartbeat.service.js';
import { LoggingModule } from './common/logging/logging.module.js';
import { QueueRedisModule } from './common/redis/redis.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

/**
 * The workers (worker.ts). Imports every module's worker side (<module>.worker.module.ts), the
 * outbox relay and the schedulers. Never a controller, and never the cache Redis
 * (docs/decisions/0003, rules 1 and 6).
 */
@Module({
  imports: [
    ConfigModule,
    LoggingModule.forProcess('worker'),
    PrismaModule,
    QueueRedisModule,
    // Worker sides go here, e.g. BookingsWorkerModule, and the outbox relay (project setup step 3).
  ],
  providers: [WorkerHeartbeat],
})
export class WorkerModule {}
