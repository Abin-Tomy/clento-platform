import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { APP_CONFIG } from '../../common/config/config.module.js';
import type { AppConfig } from '../../common/config/config.js';
import { TokenHasher } from './crypto/tokens.js';

export type EmailLinkKind = 'invite' | 'reset';

const PAGE: Record<EmailLinkKind, string> = {
  invite: 'accept-invite',
  reset: 'reset-password',
};

/**
 * The one-time links in invite and password-reset emails. The request saves the token's hash and
 * puts only a random link id in the outbox event; the worker works the same token out again from
 * that id and TOKEN_HASH_KEY. So no token is ever stored, and an email sent twice (a retry)
 * carries the same link both times.
 */
@Injectable()
export class EmailLinks {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly hasher: TokenHasher,
  ) {}

  /** For the request: the id for the event, and the hash to save. */
  create(kind: EmailLinkKind): { linkId: string; tokenHash: string } {
    const linkId = randomUUID();
    return { linkId, tokenHash: this.open(kind, linkId).tokenHash };
  }

  /** For the worker: the hash to find the record by, and the link to send. */
  open(kind: EmailLinkKind, linkId: string): { tokenHash: string; url: string } {
    const token = this.hasher.linkToken(kind, linkId);
    return {
      tokenHash: this.hasher.hash(kind, token),
      url: `${this.config.auth.dashboardUrl}/${PAGE[kind]}?token=${encodeURIComponent(token)}`,
    };
  }
}
