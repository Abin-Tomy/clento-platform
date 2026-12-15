import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

/** API side only: needs the cache Redis, which the workers never use. */
@Module({
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
