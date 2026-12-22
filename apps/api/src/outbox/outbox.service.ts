import { Inject, Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { OUTBOX_CATALOGUE, type OutboxCatalogue } from './outbox.catalogue.js';

export interface NewOutboxEvent {
  /** From OUTBOX_EVENTS (outbox.catalogue.ts). */
  type: string;
  /** Ids only: never a secret, a token or personal data. Handlers read the record itself. */
  payload: Prisma.InputJsonObject;
}

/** Writing events, for every module. */
@Injectable()
export class OutboxService {
  constructor(@Inject(OUTBOX_CATALOGUE) private readonly catalogue: OutboxCatalogue) {}

  /**
   * Saves an event in the caller's transaction, so the record and its event are saved together or
   * not at all. Returns the event's id.
   */
  async add(tx: Prisma.TransactionClient, event: NewOutboxEvent): Promise<string> {
    const handlers = Object.hasOwn(this.catalogue, event.type)
      ? this.catalogue[event.type]
      : undefined;
    if (!handlers?.length) {
      throw new Error(
        `Outbox event ${event.type} is not in outbox.catalogue.ts, or has no handler`,
      );
    }
    const { id } = await tx.outboxEvent.create({
      data: {
        type: event.type,
        payload: event.payload,
        deliveries: { create: handlers.map((handler) => ({ handler })) },
      },
      select: { id: true },
    });
    return id;
  }
}
