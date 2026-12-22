import { Inject, Injectable, Logger } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { APP_CONFIG } from '../common/config/config.module.js';
import type { AppConfig } from '../common/config/config.js';
import { outboxJobId } from './outbox.catalogue.js';

/** All a job holds: the event itself stays in PostgreSQL. */
export interface OutboxJob {
  eventId: string;
  handler: string;
}

export type OutboxJobState = 'missing' | 'failed' | 'in-progress';

const QUEUE_NAME = 'outbox';
/** A call that takes longer fails, and the row it was for stays in the outbox. */
const CALL_TIMEOUT_MS = 5_000;
/** ECS stops a task 30 seconds after asking it to. */
const CLOSE_TIMEOUT_MS = 20_000;

async function within<T>(ms: number, what: string, work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${what} took over ${ms} ms`)), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** The outbox's BullMQ queue. Connects when first used, on its own connections. */
@Injectable()
export class OutboxQueue {
  private readonly logger = new Logger(OutboxQueue.name);
  private queue: Queue<OutboxJob> | undefined;
  private worker: Worker<OutboxJob> | undefined;
  private lastFailure: string | undefined;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  /** Adds the jobs. One already on the queue (same id) is left as it is. */
  async add(jobs: OutboxJob[]): Promise<void> {
    const { attempts, backoffMs } = this.config.outbox;
    await this.call('Adding jobs', (queue) =>
      queue.addBulk(
        jobs.map(({ eventId, handler }) => ({
          name: handler,
          data: { eventId, handler },
          opts: {
            jobId: outboxJobId(eventId, handler),
            attempts,
            backoff: { type: 'exponential', delay: backoffMs },
            // A finished job goes, or its id would block queueing the row again. A failed one
            // stays: the recheck retries it.
            removeOnComplete: true,
            removeOnFail: false,
          },
        })),
      ),
    );
  }

  async state(job: OutboxJob): Promise<OutboxJobState> {
    const state = await this.call('Reading a job', (queue) => queue.getJobState(this.id(job)));
    if (state === 'unknown') return 'missing';
    return state === 'failed' ? 'failed' : 'in-progress';
  }

  /** Runs a failed job again, with all its attempts. */
  async retry(job: OutboxJob): Promise<void> {
    await this.call('Retrying a job', async (queue) => {
      const failed = await queue.getJob(this.id(job));
      await failed?.retry('failed', { resetAttemptsMade: true, resetAttemptsStarted: true });
    });
  }

  async remove(job: OutboxJob): Promise<void> {
    await this.call('Removing a job', (queue) => queue.remove(this.id(job)));
  }

  /** Starts handling jobs in this process. */
  process(handle: (job: OutboxJob) => Promise<void>): void {
    this.worker = new Worker<OutboxJob>(QUEUE_NAME, (job) => handle(job.data), {
      connection: { url: this.config.queueRedisUrl, maxRetriesPerRequest: null },
      concurrency: this.config.outbox.concurrency,
    });
    this.watch(this.worker);
  }

  /** Stops taking jobs, waits for those being handled, and disconnects. */
  async close(): Promise<void> {
    for (const part of [this.worker, this.queue]) {
      try {
        if (part) await within(CLOSE_TIMEOUT_MS, 'Closing the outbox queue', part.close());
      } catch (err) {
        this.logger.warn({ err }, 'Outbox queue did not close cleanly');
      }
    }
  }

  private id({ eventId, handler }: OutboxJob): string {
    return outboxJobId(eventId, handler);
  }

  private call<T>(what: string, run: (queue: Queue<OutboxJob>) => Promise<T>): Promise<T> {
    if (!this.queue) {
      this.queue = new Queue<OutboxJob>(QUEUE_NAME, {
        connection: { url: this.config.queueRedisUrl, maxRetriesPerRequest: 1 },
      });
      this.watch(this.queue);
    }
    return within(CALL_TIMEOUT_MS, what, run(this.queue));
  }

  /** BullMQ reports every failed reconnect: log each kind of failure once. */
  private watch(part: { on(event: 'error', listener: (err: Error) => void): unknown }): void {
    part.on('error', (err: NodeJS.ErrnoException) => {
      const failure = err.code ?? err.message;
      if (failure === this.lastFailure) return;
      this.lastFailure = failure;
      this.logger.warn({ err }, 'Outbox queue error; retrying');
    });
  }
}
