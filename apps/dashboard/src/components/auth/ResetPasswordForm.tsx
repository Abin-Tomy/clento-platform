'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { resetPassword } from '@/lib/data/actions/auth';
import { PASSWORD_MIN, newPasswordError } from '@/lib/data/authRules';
import { FOCUS_RING } from '@/lib/ui';
import { FormNotice } from './FormNotice';
import { PasswordInput } from './PasswordInput';

const LINK = cn('touch-area rounded-full text-xs text-lavender hover:underline', FOCUS_RING);

interface Errors {
  password?: string;
  confirm?: string;
}

/** A new password from the emailed link. The next sign-in still asks for the authenticator. */
export function ResetPasswordForm({ token }: { token: string }) {
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [linkDead, setLinkDead] = useState(!token);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password') ?? '');
    const confirm = String(data.get('confirm') ?? '');
    const found: Errors = { password: newPasswordError(password) };
    if (!found.password && password !== confirm) found.confirm = 'The two passwords differ.';
    setErrors(found);
    setFormError(null);
    if (found.password) return passwordRef.current?.focus();
    if (found.confirm) return confirmRef.current?.focus();

    setLoading(true);
    const result = await resetPassword({ token, password });
    setLoading(false);
    if (result.ok) return setDone(true);
    if (result.code === 'RESET_INVALID') return setLinkDead(true);
    if (result.fields?.password) setErrors({ password: result.fields.password });
    else setFormError(result.error);
  }

  if (done)
    return (
      <div>
        <FormNotice tone="info">
          Your password is changed and you are signed out everywhere. Sign in with the new password
          and your authenticator code.
        </FormNotice>
        <Link href="/login" className={LINK}>
          Go to sign in
        </Link>
      </div>
    );

  if (linkDead)
    return (
      <div>
        <FormNotice>
          This reset link has expired or was already used. Links work once, for 30 minutes.
        </FormNotice>
        <Link href="/forgot-password" className={LINK}>
          Send a new link
        </Link>
      </div>
    );

  return (
    // post: sent before the page is interactive, the browser submits the form itself, and a GET
    // would put the password in the address, the history and the server logs.
    <form method="post" noValidate onSubmit={onSubmit} aria-label="Choose a new password">
      {formError && <FormNotice>{formError}</FormNotice>}
      <Field
        label="New password"
        tone="dark"
        hint={errors.password ? undefined : `At least ${PASSWORD_MIN} characters.`}
        error={errors.password}
      >
        {(p) => (
          <PasswordInput
            control={p}
            name="password"
            autoComplete="new-password"
            placeholder="Choose a new password"
            inputRef={passwordRef}
            onChange={() => errors.password && setErrors((e) => ({ ...e, password: undefined }))}
          />
        )}
      </Field>
      <Field label="Repeat the new password" tone="dark" error={errors.confirm}>
        {(p) => (
          <PasswordInput
            control={p}
            name="confirm"
            autoComplete="new-password"
            placeholder="Type it again"
            inputRef={confirmRef}
            onChange={() => errors.confirm && setErrors((e) => ({ ...e, confirm: undefined }))}
          />
        )}
      </Field>
      <Button type="submit" variant="accent" size="lg" loading={loading} className="mt-5 w-full">
        Save new password
      </Button>
    </form>
  );
}
