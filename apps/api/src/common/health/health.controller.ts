import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators.js';
import { ApiError } from '../errors/api-error.js';
import { ApiErrorResponse } from '../openapi/error-schema.js';
import { HealthLiveDto, HealthReadyDto } from './health.dto.js';
import { type Dependency, HealthService } from './health.service.js';

/**
 * Outside the route groups, with no login.
 *
 * - GET /health: the process is up and serving HTTP. The load balancer uses this. It checks no
 *   dependency on purpose: if PostgreSQL is down, replacing healthy API tasks would not help.
 * - GET /health/ready: PostgreSQL and both Redis instances answer. For deploy checks and
 *   monitoring. 503 with the shared error shape when any is down.
 */
@ApiTags('health')
@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'The process is up. Checks no dependency (load balancer check).' })
  @ApiOkResponse({ type: HealthLiveDto })
  live(): HealthLiveDto {
    return { status: 'ok' };
  }

  @Get('ready')
  @ApiOperation({ summary: 'PostgreSQL and both Redis instances answer (deploy checks).' })
  @ApiOkResponse({ type: HealthReadyDto })
  @ApiErrorResponse(HttpStatus.SERVICE_UNAVAILABLE, 'NOT_READY: a dependency is down.')
  async ready(): Promise<HealthReadyDto> {
    const checks = await this.health.check();
    const down = (Object.keys(checks) as Dependency[]).filter((name) => checks[name] === 'down');
    if (down.length > 0) {
      throw new ApiError(
        HttpStatus.SERVICE_UNAVAILABLE,
        'NOT_READY',
        `Not ready. Down: ${down.join(', ')}.`,
      );
    }
    return { status: 'ok', checks };
  }
}
