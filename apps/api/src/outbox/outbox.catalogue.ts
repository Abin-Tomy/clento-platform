/*
 * Every event and the handlers that act on it. The handler names are saved with the event, so
 * during a deploy an older worker leaves work it does not know for the newer one.
 *
 * To add an event: list it here, write it with OutboxService.add() in the transaction that
 * changes the record, and add an OutboxHandler with each name to the module's worker side. The
 * worker refuses to start when this list and its handlers do not match.
 */

/** Event type -> handler names. */
export type OutboxCatalogue = Readonly<Record<string, readonly string[]>>;

export const OUTBOX_EVENTS: OutboxCatalogue = {
  'auth.invite-email-requested': ['send-invite-email'],
  'auth.reset-email-requested': ['send-reset-email'],
};

/** Injection token, so tests can use their own events. */
export const OUTBOX_CATALOGUE = Symbol('OUTBOX_CATALOGUE');

/** `send-invoice`: it becomes part of the BullMQ job id, where ":" is not allowed. */
export const HANDLER_NAME = /^[a-z][a-z0-9-]*$/;

/** The BullMQ job id (docs/decisions/0003, rule 4). The same work always has the same id. */
export function outboxJobId(eventId: string, handler: string): string {
  return `${eventId}.${handler}`;
}
