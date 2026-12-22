'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clearBackGuard } from '@/components/session/backGuardMarker';
import { markTab } from '@/components/session/tabMarker';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { acceptInvite } from '@/lib/data/actions/auth';
import { PASSWORD_MIN, newPasswordError } from '@/lib/data/authRules';
import { FOCUS_RING } from '@/lib/ui';
import type { InviteView } from '@/types/actions';
import { AuthenticatorSetupStep } from './AuthenticatorSetupStep';
import { FormNotice } from './FormNotice';
import { PasswordInput } from './PasswordInput';

interface Errors {
  name?: string;
  password?: string;
}

const NAME_MAX = 120;

/**
 * Joining from an invite: a name and a password, then the authenticator set-up and the recovery
 * codes, then the dashboard. A null invite is unknown, expired, used or cancelled.
 */
export function AcceptInviteForm({
  token,
  invite: opened,
}: {
  token: string;
  invite: InviteView | null;
}) {
  const router = useRouter();
  // The invite as it was when the page opened. Accepting it sets cookies, so Next.js renders the
  // page again, and by then the invite is used (null): the set-up step must stay on screen.
  const [invite] = useState(opened);
  const nameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [step, setStep] = useState<'details' | 'setup'>('details');
  const [loading, setLoading] = useState(false);
  // The new account marks its own first dashboard page for the Back popup (BackGuard), and this
  // tab as signed in here (TabSession).
  useEffect(() => {
    clearBackGuard();
    markTab();
  }, []);

  // The invite is used once accepted, so a set-up that fails (it took too long) carries on from
  // sign-in with the new password, which leads back to the authenticator set-up.
  const restart = useCallback(() => router.push('/login'), [router]);

  if (step === 'setup')
    return (
      <AuthenticatorSetupStep
        onRestart={restart}
        onDone={() => {
          router.replace('/overview');
          router.refresh();
        }}
      />
    );

  if (!invite)
    return (
      <div>
        <FormNotice>
          This invite has expired, was cancelled or was already used. Ask an Owner to send a new
          one.
        </FormNotice>
        <Link
          href="/login"
          className={cn(
            'touch-area rounded-full text-xs text-lavender hover:underline',
            FOCUS_RING,
          )}
        >
          Go to sign in
        </Link>
      </div>
    );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const password = String(data.get('password') ?? '');
    const found: Errors = {
      name: !name ? 'Enter your name.' : name.length > NAME_MAX ? 'Use a shorter name.' : undefined,
      password: newPasswordError(password),
    };
    setErrors(found);
    setFormError(null);
    if (found.name) return nameRef.current?.focus();
    if (found.password) return passwordRef.current?.focus();

    setLoading(true);
    const result = await acceptInvite({ token, name, password });
    setLoading(false);
    if (result.ok) return setStep('setup');
    if (result.fields?.password) setErrors({ password: result.fields.password });
    else if (result.fields?.name) setErrors({ name: result.fields.name });
    else setFormError(result.error);
  }

  return (
    // post: sent before the page is interactive, the browser submits the form itself, and a GET
    // would put the password in the address, the history and the server logs.
    <form method="post" noValidate onSubmit={onSubmit} aria-label="Accept your invite">
      <FormNotice tone="info">
        {invite.invitedBy ?? 'An Owner'} invited {invite.email} to join as {invite.roleLabel}. The
        invite works until {invite.expires}.
      </FormNotice>
      {formError && <FormNotice>{formError}</FormNotice>}
      <Field label="Your name" tone="dark" error={errors.name}>
        {(p) => (
          <Input
            {...p}
            ref={nameRef}
            tone="dark"
            size="lg"
            name="name"
            autoComplete="name"
            maxLength={NAME_MAX}
            placeholder="As your team knows you"
            onChange={() => errors.name && setErrors((e) => ({ ...e, name: undefined }))}
          />
        )}
      </Field>
      <Field
        label="Password"
        tone="dark"
        hint={errors.password ? undefined : `At least ${PASSWORD_MIN} characters.`}
        error={errors.password}
      >
        {(p) => (
          <PasswordInput
            control={p}
            name="password"
            autoComplete="new-password"
            placeholder="Choose a password"
            inputRef={passwordRef}
            onChange={() => errors.password && setErrors((e) => ({ ...e, password: undefined }))}
          />
        )}
      </Field>
      <Button type="submit" variant="accent" size="lg" loading={loading} className="mt-5 w-full">
        Continue
      </Button>
    </form>
  );
}
