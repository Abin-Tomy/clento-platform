import { Inject, Injectable, Logger } from '@nestjs/common';
import { APP_CONFIG } from '../common/config/config.module.js';
import type { AppConfig } from '../common/config/config.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OutboxRegistry } from './outbox.handler.js';
import { type OutboxJob, OutboxQueue } from './outbox.queue.js';

const MAX_ROUND_DELAY_SECONDS = 3_600;
const MAX_ERROR_LENGTH = 500;
/** Longer than a queue call may take, so a slow Redis fails the call and not the transaction. */
const TRANSACTION = { maxWait: 5_000, timeout: 20_000 };

/** How long to wait after a failed round: twice as long each time, up to an hour. */
export function roundDelaySeconds(rounds: number, recheckSeconds: number): number {
  return Math.min(recheckSeconds * 2 ** rounds, MAX_ROUND_DELAY_SECONDS);
}

interface Row extends OutboxJob {
  id: string;
  rounds: number;
}

/**
 * Moves work between the outbox and the queue (docs/decisions/0003, rule 4). Safe to run in
 * several workers at once: each claims its own rows with FOR UPDATE SKIP LOCKED and holds them
 * until they are marked. If anything fails the rows stay as they were, and adding a job twice is
 * harmless because its id is the same.
 */
@Injectable()
export class OutboxRelay {
  private readonly logger = new Logger(OutboxRelay.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly queue: OutboxQueue,
    private readonly registry: OutboxRegistry,
  ) {}

  /** Puts one batch of new rows on the queue. Returns how many; a full batch means more may wait. */
  relay(now = new Date()): Promise<number> {
    const { batchSize } = this.config.outbox;
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Row[]>`
        SELECT d.id, d.event_id AS "eventId", d.handler, d.rounds
        FROM outbox_deliveries d
        JOIN outbox_events e ON e.id = d.event_id
        WHERE d.status = 'pending' AND e.type || ' ' || d.handler = ANY(${this.registry.work()})
        ORDER BY d.created_at
        LIMIT ${batchSize}
        FOR UPDATE OF d SKIP LOCKED`;
      if (rows.length === 0) return 0;
      await this.queue.add(rows);
      await tx.outboxDelivery.updateMany({
        where: { id: { in: rows.map((row) => row.id) } },
        data: { status: 'queued', checkAt: this.nextCheck(now) },
      });
      return rows.length;
    }, TRANSACTION);
  }

  /**
   * Looks at one batch of rows that were queued a while ago and are still not done: queues again
   * those the queue lost, retries those that failed, and gives up after OUTBOX_MAX_ROUNDS rounds.
   */
  async recheck(now = new Date()): Promise<number> {
    const { batchSize, maxRounds, recheckSeconds } = this.config.outbox;
    const gaveUp: Row[] = [];
    const checked = await this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Row[]>`
        SELECT id, event_id AS "eventId", handler, rounds
        FROM outbox_deliveries
        WHERE status = 'queued' AND check_at <= ${now}
        ORDER BY check_at
        LIMIT ${batchSize}
        FOR UPDATE SKIP LOCKED`;
      for (const row of rows) {
        const state = await this.queue.state(row);
        if (state !== 'failed') {
          if (state === 'missing') await this.queue.add([row]);
          await tx.outboxDelivery.update({
            where: { id: row.id },
            data: { checkAt: this.nextCheck(now) },
          });
          continue;
        }
        const rounds = row.rounds + 1;
        if (rounds >= maxRounds) {
          // Off the queue, so setting the row back to pending later queues it again.
          await this.queue.remove(row);
          await tx.outboxDelivery.update({
            where: { id: row.id },
            data: { status: 'failed', rounds, checkAt: null, finishedAt: now },
          });
          gaveUp.push({ ...row, rounds });
          continue;
        }
        await this.queue.retry(row);
        await tx.outboxDelivery.update({
          where: { id: row.id },
          data: {
            rounds,
            checkAt: new Date(now.getTime() + roundDelaySeconds(rounds, recheckSeconds) * 1000),
          },
        });
      }
      return rows.length;
    }, TRANSACTION);
    for (const { eventId, handler, rounds } of gaveUp) {
      // `alert` is what monitoring looks for.
      this.logger.error(
        { alert: 'outbox-failed', eventId, handler, rounds },
        'Outbox work failed for good: someone has to look at it',
      );
    }
    return checked;
  }

  /** Handles one job: skips work already finished, and marks it done only when it succeeded. */
  async handle({ eventId, handler }: OutboxJob): Promise<void> {
    const delivery = await this.prisma.outboxDelivery.findUnique({
      where: { eventId_handler: { eventId, handler } },
      include: { event: true },
    });
    if (!delivery || delivery.status === 'done' || delivery.status === 'failed') return;
    const unfinished = { id: delivery.id, status: { in: ['pending' as const, 'queued' as const] } };
    try {
      const found = this.registry.find(handler);
      // During a deploy, a newer worker's job: it is retried until that worker takes it.
      if (!found) throw new Error(`This worker has no handler ${handler}`);
      const { id, type, payload, createdAt } = delivery.event;
      await found.handle({ id, type, payload, createdAt });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn({ err, eventId, handler }, 'Outbox handler failed; it is tried again');
      await this.prisma.outboxDelivery.updateMany({
        where: unfinished,
        data: { lastError: message.slice(0, MAX_ERROR_LENGTH) },
      });
      throw err;
    }
    await this.prisma.outboxDelivery.updateMany({
      where: unfinished,
      data: { status: 'done', checkAt: null, lastError: null, finishedAt: new Date() },
    });
  }

  private nextCheck(now: Date): Date {
    return new Date(now.getTime() + this.config.outbox.recheckSeconds * 1000);
  }
}
