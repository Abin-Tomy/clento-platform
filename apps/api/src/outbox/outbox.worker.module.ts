import { Global, Module } from '@nestjs/common';
import { OutboxRegistry } from './outbox.handler.js';
import { OutboxModule } from './outbox.module.js';
import { OutboxQueue } from './outbox.queue.js';
import { OutboxRelay } from './outbox.relay.js';
import { OutboxRunner } from './outbox.runner.js';

/** Workers only: the relay, the recheck and the queue. Global so handlers find the registry. */
@Global()
@Module({
  imports: [OutboxModule],
  providers: [OutboxRegistry, OutboxQueue, OutboxRelay, OutboxRunner],
  exports: [OutboxRegistry],
})
export class OutboxWorkerModule {}
