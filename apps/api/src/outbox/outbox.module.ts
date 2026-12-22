import { Global, Module } from '@nestjs/common';
import { OUTBOX_CATALOGUE, OUTBOX_EVENTS } from './outbox.catalogue.js';
import { OutboxService } from './outbox.service.js';

/** Writing events: API and workers. The relay and the handlers are in OutboxWorkerModule. */
@Global()
@Module({
  providers: [OutboxService, { provide: OUTBOX_CATALOGUE, useValue: OUTBOX_EVENTS }],
  exports: [OutboxService, OUTBOX_CATALOGUE],
})
export class OutboxModule {}
