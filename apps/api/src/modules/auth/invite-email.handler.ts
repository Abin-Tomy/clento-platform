import { Injectable, Logger } from '@nestjs/common';
import { type OutboxEvent, OutboxHandler } from '../../outbox/outbox.handler.js';
import type { InviteEmailRequested } from './auth.events.js';
import { Clock } from './clock.js';
import { EmailLinks } from './email-links.js';
import { EmailSender } from './senders/senders.js';
import { AuthStore } from './store/auth.repo.js';

/** Sends an invite email. Safe to repeat: the link is the same each time. */
@Injectable()
export class InviteEmailHandler extends OutboxHandler {
  readonly name = 'send-invite-email';
  private readonly logger = new Logger(InviteEmailHandler.name);

  constructor(
    private readonly store: AuthStore,
    private readonly links: EmailLinks,
    private readonly email: EmailSender,
    private readonly clock: Clock,
  ) {
    super();
  }

  async handle(event: OutboxEvent): Promise<void> {
    const { inviteId, linkId, sentById } = event.payload as InviteEmailRequested;
    const { tokenHash, url } = this.links.open('invite', linkId);
    const invite = await this.store.repo.findInviteByHash(tokenHash);
    // Not found: the invite was sent again since, and that email has the link that works.
    if (
      !invite ||
      invite.acceptedAt !== null ||
      invite.cancelledAt !== null ||
      invite.expiresAt <= this.clock.now()
    ) {
      this.logger.log({ inviteId }, 'Invite email skipped: its link does not work any more');
      return;
    }
    const sender = await this.store.repo.findUser(sentById);
    await this.email.send({
      to: invite.email,
      subject: 'You are invited to the Clento dashboard',
      text: [
        `${sender?.name ?? 'The Clento office'} has invited you to the Clento dashboard.`,
        '',
        `Accept the invite and set your password: ${url}`,
        '',
        'The link works once and expires in 7 days. If you did not expect it, ignore this email.',
      ].join('\n'),
    });
  }
}
