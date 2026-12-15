import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiError } from '../errors/api-error.js';
import { type Dependency, type DependencyState, HealthService } from './health.service.js';

/**
 * Outside the route groups, with no login.
 *
 * - GET /health: the process is up and serving HTTP. The load balancer uses this. It checks no
 *   dependency on purpose: if PostgreSQL is down, replacing healthy API tasks would not help.
 * - GET /health/ready: PostgreSQL and both Redis instances answer. For deploy checks and
 *   monitoring. 503 with the shared error shape when any is down.
 */
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('ready')
  async ready(): Promise<{ status: 'ok'; checks: Record<Dependency, DependencyState> }> {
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
