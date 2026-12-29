'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { verifySignInCode } from '@/lib/data/actions/auth';
import { recoveryCodeError, totpError } from '@/lib/data/authRules';
import { FOCUS_RING } from '@/lib/ui';
import { FormNotice } from './FormNotice';
import type { SignInFailure } from './SignInAlert';

/** Answers that mean "start again from the email and password". */
const RESTART_CODES = new Set(['CHALLENGE_INVALID', 'SIGN_IN_LOCKED', 'ACCOUNT_DISABLED']);

/**
 * Sign-in step 2: the 6-digit code from the authenticator app, or one recovery code. A right
 * code opens the dashboard (the server action redirects); a wrong one is shown under the field.
 * Too many attempts (and an expired or ended sign-in) go back to the password step, where
 * LoginForm shows the lock as a popup.
 */
export function CodeStep({
  next,
  onRestart,
}: {
  next?: string;
  onRestart: (failure: SignInFailure) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const value = String(new FormData(event.currentTarget).get('code') ?? '');
    const found = recovery ? recoveryCodeError(value) : totpError(value);
    setError(found);
    if (found) return inputRef.current?.focus();

    setLoading(true);
    const result = await verifySignInCode(
      recovery ? { recoveryCode: value, next } : { code: value, next },
    );
    // On success the action redirects, so only a failure comes back.
    setLoading(false);
    if (result.ok) return;
    if (RESTART_CODES.has(result.code)) {
      return onRestart({
        code: result.code,
        message: result.error,
        retryAfterSeconds: result.retryAfterSeconds,
      });
    }
    setError(result.error);
    inputRef.current?.select();
  }

  return (
    <form noValidate onSubmit={onSubmit} aria-label="Two-step sign-in">
      <FormNotice tone="info">
        {recovery
          ? 'Enter one of the recovery codes you saved when you set up your authenticator. Each works once.'
          : 'Open your authenticator app and enter the 6-digit code for Clento.'}
      </FormNotice>
      <Field label={recovery ? 'Recovery code' : 'Authenticator code'} tone="dark" error={error}>
        {(p) => (
          <Input
            {...p}
            key={recovery ? 'recovery' : 'totp'}
            ref={inputRef}
            tone="dark"
            size="lg"
            name="code"
            autoFocus
            autoComplete="one-time-code"
            inputMode={recovery ? 'text' : 'numeric'}
            maxLength={recovery ? 32 : 7}
            placeholder={recovery ? 'XXXX-XXXX' : '123456'}
            onChange={() => error && setError(undefined)}
          />
        )}
      </Field>
      <div className="mt-1.5 flex items-center justify-between gap-4 px-1.5">
        <button
          type="button"
          onClick={() => {
            setRecovery((v) => !v);
            setError(undefined);
          }}
          className={cn('touch-area rounded-full text-xs text-sky hover:underline', FOCUS_RING)}
        >
          {recovery ? 'Use the authenticator app' : 'Use a recovery code'}
        </button>
        <button
          type="button"
          onClick={() =>
            onRestart({
              code: 'START_AGAIN',
              message: 'Enter your email and password to start again.',
            })
          }
          className={cn(
            'touch-area rounded-full text-xs text-white/60 hover:underline',
            FOCUS_RING,
          )}
        >
          Start again
        </button>
      </div>
      <Button type="submit" variant="accent" size="lg" loading={loading} className="mt-5 w-full">
        Verify and sign in
      </Button>
    </form>
  );
}
