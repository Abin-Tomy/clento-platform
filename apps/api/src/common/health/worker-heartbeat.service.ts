import { writeFile } from 'node:fs/promises';
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { APP_CONFIG } from '../config/config.module.js';
import type { AppConfig } from '../config/config.js';

/**
 * The worker has no HTTP port, so its ECS health check is a command (docs/decisions/0003, rule 7):
 * `node dist/worker-health.js` passes while this file was written recently. The timer also keeps
 * the worker process running while it has no queue processors yet.
 */
@Injectable()
export class WorkerHeartbeat implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(WorkerHeartbeat.name);
  private timer: NodeJS.Timeout | undefined;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.beat();
    this.timer = setInterval(() => void this.beat(), this.config.workerHeartbeatIntervalMs);
  }

  onApplicationShutdown(): void {
    clearInterval(this.timer);
  }

  private async beat(): Promise<void> {
    try {
      await writeFile(this.config.workerHeartbeatFile, new Date().toISOString());
    } catch (err) {
      this.logger.error({ err }, 'Could not write the worker heartbeat file');
    }
  }
}
