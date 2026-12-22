import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { HANDLER_NAME, OUTBOX_CATALOGUE, type OutboxCatalogue } from './outbox.catalogue.js';

export interface OutboxEvent {
  id: string;
  type: string;
  payload: Prisma.JsonValue;
  createdAt: Date;
}

/** The handlers this worker has. */
@Injectable()
export class OutboxRegistry {
  private readonly handlers = new Map<string, OutboxHandler>();

  constructor(@Inject(OUTBOX_CATALOGUE) private readonly catalogue: OutboxCatalogue) {}

  register(handler: OutboxHandler): void {
    if (!HANDLER_NAME.test(handler.name)) {
      throw new Error(`Outbox handler name "${handler.name}" must look like send-invoice`);
    }
    if (this.handlers.has(handler.name)) {
      throw new Error(`Two outbox handlers are named ${handler.name}`);
    }
    this.handlers.set(handler.name, handler);
  }

  find(name: string): OutboxHandler | undefined {
    return this.handlers.get(name);
  }

  /** `<type> <handler>` for all the work this worker can do. */
  work(): string[] {
    return Object.entries(this.catalogue).flatMap(([type, names]) =>
      names.map((name) => `${type} ${name}`),
    );
  }

  /** Throws when the catalogue names a handler nobody wrote, or a handler is not in it. */
  check(): void {
    const listed = new Set(Object.values(this.catalogue).flat());
    const missing = [...listed].filter((name) => !this.handlers.has(name));
    const unlisted = [...this.handlers.keys()].filter((name) => !listed.has(name));
    if (missing.length > 0 || unlisted.length > 0) {
      throw new Error(
        `Outbox catalogue and handlers differ. No handler: ${missing.join(', ') || 'none'}. ` +
          `Not in the catalogue: ${unlisted.join(', ') || 'none'}.`,
      );
    }
  }
}

/**
 * Does one thing about an event, such as sending an SMS. Extend it on a module's worker side
 * (<module>.worker.module.ts) and list it as a provider there; it registers itself.
 *
 * An event can arrive more than once (a crash after the work and before it was marked done), so
 * handle() must be safe to repeat. Throw to have it retried.
 */
@Injectable()
export abstract class OutboxHandler implements OnModuleInit {
  /** As listed in outbox.catalogue.ts, for example `send-invoice`. */
  abstract readonly name: string;

  @Inject(OutboxRegistry)
  private readonly outboxRegistry!: OutboxRegistry;

  onModuleInit(): void {
    this.outboxRegistry.register(this);
  }

  abstract handle(event: OutboxEvent): Promise<void>;
}
