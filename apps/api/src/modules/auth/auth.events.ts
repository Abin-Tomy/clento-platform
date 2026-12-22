/*
 * The outbox events of Login and roles (listed in src/outbox/outbox.catalogue.ts), and what each
 * holds: ids only. A link id is not the link: see email-links.ts.
 */

export const INVITE_EMAIL_REQUESTED = 'auth.invite-email-requested';
export type InviteEmailRequested = {
  inviteId: string;
  linkId: string;
  /** Who invited, or who sent the invite again. */
  sentById: string;
};

export const RESET_EMAIL_REQUESTED = 'auth.reset-email-requested';
export type ResetEmailRequested = { userId: string; linkId: string };
