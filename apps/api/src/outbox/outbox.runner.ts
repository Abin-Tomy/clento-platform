import { setTimeout as sleep } from 'node:timers/promises';
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { APP_CONFIG } from '../common/config/config.module.js';
import type { AppConfig } from '../common/config/config.js';
import { OutboxRegistry } from './outbox.handler.js';
import { OutboxQueue } from './outbox.queue.js';
import { OutboxRelay } from './outbox.relay.js';

/** Runs the relay, the recheck and the handlers for as long as the worker runs. */
@Injectable()
export class OutboxRunner implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(OutboxRunner.name);
  private readonly stopping = new AbortController();
  private loops: Promise<void>[] = [];

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly registry: OutboxRegistry,
    private readonly queue: OutboxQueue,
    private readonly relay: OutboxRelay,
  ) {}

  /** After every module's onModuleInit, so all handlers are registered. */
  onApplicationBootstrap(): void {
    this.registry.check();
    if (this.registry.work().length === 0) {
      this.logger.log('No outbox events yet: the relay is not started');
      return;
    }
    const { pollMs, recheckSeconds } = this.config.outbox;
    this.queue.process((job) => this.relay.handle(job));
    this.loops = [
      this.repeat('relay', pollMs, () => this.relay.relay()),
      this.repeat('recheck', recheckSeconds * 1000, () => this.relay.recheck()),
    ];
  }

  /** Before the database client disconnects: finishes the work in hand. */
  async onModuleDestroy(): Promise<void> {
    this.stopping.abort();
    await Promise.all(this.loops);
    await this.queue.close();
  }

  /** Runs `batch` every `ms`, and again at once while it returns a full batch. */
  private async repeat(name: string, ms: number, batch: () => Promise<number>): Promise<void> {
    const { signal } = this.stopping;
    let failing = false;
    while (!signal.aborted) {
      try {
        while ((await batch()) >= this.config.outbox.batchSize && !signal.aborted);
        if (failing) this.logger.log(`Outbox ${name} works again`);
        failing = false;
      } catch (err) {
        // Once per outage, not every second. The rows are safe in the outbox.
        if (!failing) this.logger.error({ err }, `Outbox ${name} failed; trying again`);
        failing = true;
      }
      await sleep(ms, undefined, { signal }).catch(() => undefined);
    }
  }
}
