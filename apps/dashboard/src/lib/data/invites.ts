import 'server-only';
import type { InviteView } from '@/types/actions';
import { ApiFailure, anonymous, api, call } from './api/client';
import { apiBaseUrl } from './api/session';
import { ROLE_LABELS } from './teamRules';

const EXPIRY = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});

/** The invite behind an emailed link, or null when it is unknown, expired, used or cancelled. */
export async function getInvite(token: string): Promise<InviteView | null> {
  if (!apiBaseUrl() || !token) return null;
  try {
    const res = await call(
      api().GET('/v1/admin/auth/invites/{token}', {
        ...anonymous,
        params: { path: { token } },
      }),
      { signIn: true },
    );
    return {
      email: res.email,
      roleLabel: ROLE_LABELS[res.role],
      invitedBy: res.invitedBy.name,
      expires: EXPIRY.format(new Date(res.expiresAt)),
    };
  } catch (error) {
    if (error instanceof ApiFailure && (error.code === 'INVITE_INVALID' || error.status === 400))
      return null;
    throw error;
  }
}
