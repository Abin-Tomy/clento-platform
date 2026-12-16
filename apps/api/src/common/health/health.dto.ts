import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import type { Dependency, DependencyState } from './health.service.js';

/*
 * Response shapes of the health routes, for the OpenAPI file. Every DTO property carries its own
 * @ApiProperty: there is no Swagger compiler plugin to infer them (apps/api/README.md, OpenAPI).
 */

const DEPENDENCY_STATES: DependencyState[] = ['up', 'down'];

@ApiSchema({ name: 'HealthLive' })
export class HealthLiveDto {
  @ApiProperty({ enum: ['ok'] })
  status: 'ok';
}

@ApiSchema({ name: 'HealthChecks' })
export class HealthChecksDto implements Record<Dependency, DependencyState> {
  @ApiProperty({ enum: DEPENDENCY_STATES })
  postgres: DependencyState;

  @ApiProperty({ enum: DEPENDENCY_STATES })
  cacheRedis: DependencyState;

  @ApiProperty({ enum: DEPENDENCY_STATES })
  queueRedis: DependencyState;
}

@ApiSchema({ name: 'HealthReady' })
export class HealthReadyDto {
  @ApiProperty({ enum: ['ok'] })
  status: 'ok';

  @ApiProperty({ type: HealthChecksDto })
  checks: HealthChecksDto;
}
