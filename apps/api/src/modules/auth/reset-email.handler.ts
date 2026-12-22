import { Injectable, Logger } from '@nestjs/common';
import { type OutboxEvent, OutboxHandler } from '../../outbox/outbox.handler.js';
import type { ResetEmailRequested } from './auth.events.js';
import { Clock } from './clock.js';
import { EmailLinks } from './email-links.js';
import { EmailSender } from './senders/senders.js';
import { AuthStore } from './store/auth.repo.js';

/** Sends a password-reset email. Safe to repeat: the link is the same each time. */
@Injectable()
export class ResetEmailHandler extends OutboxHandler {
  readonly name = 'send-reset-email';
  private readonly logger = new Logger(ResetEmailHandler.name);

  constructor(
    private readonly store: AuthStore,
    private readonly links: EmailLinks,
    private readonly email: EmailSender,
    private readonly clock: Clock,
  ) {
    super();
  }

  async handle(event: OutboxEvent): Promise<void> {
    const { userId, linkId } = event.payload as ResetEmailRequested;
    const { tokenHash, url } = this.links.open('reset', linkId);
    const reset = await this.store.repo.findResetByHash(tokenHash);
    const user = await this.store.repo.findUser(userId);
    if (
      !reset ||
      reset.usedAt !== null ||
      reset.expiresAt <= this.clock.now() ||
      !user?.email ||
      user.archivedAt !== null ||
      user.status !== 'active'
    ) {
      this.logger.warn({ userId }, 'Reset email skipped: its link does not work any more');
      return;
    }
    await this.email.send({
      to: user.email,
      subject: 'Reset your Clento dashboard password',
      text: [
        'Someone asked to reset the password of your Clento dashboard account.',
        '',
        `Set a new password: ${url}`,
        '',
        'The link works once, for 30 minutes from when it was asked for. You will still need your',
        'authenticator app to sign in. If you did not ask for this, ignore this email.',
      ].join('\n'),
    });
  }
}
