'use client';

import type { Icon } from '@phosphor-icons/react';
import { LockKey, PlugsConnected, UserMinus, WarningCircle } from '@phosphor-icons/react/ssr';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

/** A sign-in failure from the API, shown as a centred popup over the login panel. */
export interface SignInFailure {
  code: string;
  /** The API's message, safe to show. */
  message: string;
  retryAfterSeconds?: number;
}

interface Look {
  title: string;
  icon: Icon;
  action: string;
}

const LOOKS: Record<string, Look> = {
  SIGN_IN_LOCKED: { title: 'Login failed', icon: LockKey, action: 'OK' },
  ACCOUNT_DISABLED: { title: 'Account disabled', icon: UserMinus, action: 'OK' },
  API_UNREACHABLE: { title: 'Server not reachable', icon: PlugsConnected, action: 'Try again' },
};
const LOGIN_FAILED: Look = { title: 'Login failed', icon: WarningCircle, action: 'Try again' };

/** "Try again in about 15 minutes." from Retry-After. */
function waitText(seconds: number | undefined): string {
  if (!seconds) return 'Wait a few minutes, then try again.';
  if (seconds < 60) return 'Try again in under a minute.';
  const minutes = Math.ceil(seconds / 60);
  return `Try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`;
}

function descriptionOf(failure: SignInFailure): string {
  switch (failure.code) {
    case 'SIGN_IN_LOCKED':
      return `Too many attempts. Sign-in is paused for this account after too many wrong passwords or codes. ${waitText(failure.retryAfterSeconds)}`;
    case 'ACCOUNT_DISABLED':
      return 'This account can no longer sign in. Ask an Owner if you think this is a mistake.';
    default:
      return failure.message;
  }
}

/**
 * A centred dialog (the shared Modal) for sign-in failures that need more than a line on the
 * form. LoginForm opens it only for SIGN_IN_LOCKED (too many attempts); a wrong password, a wrong
 * code and the other answers stay inline on the form.
 */
export function SignInAlert({
  failure,
  onClose,
}: {
  failure: SignInFailure | null;
  onClose: () => void;
}) {
  const look = (failure && LOOKS[failure.code]) ?? LOGIN_FAILED;
  const AlertIcon = look.icon;
  return (
    <Modal
      open={failure !== null}
      onClose={onClose}
      title={look.title}
      description={failure ? descriptionOf(failure) : undefined}
      maxWidth={400}
      footer={
        <Button variant="primary" autoFocus onClick={onClose}>
          {look.action}
        </Button>
      }
    >
      <span
        aria-hidden
        className="grid size-12 place-items-center rounded-2xl bg-status-red-bg text-status-red"
      >
        <AlertIcon size={22} weight="duotone" />
      </span>
    </Modal>
  );
}
