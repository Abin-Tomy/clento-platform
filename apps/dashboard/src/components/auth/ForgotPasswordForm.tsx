'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { requestPasswordReset } from '@/lib/data/actions/auth';
import { emailError } from '@/lib/data/authRules';
import { FOCUS_RING } from '@/lib/ui';
import { FormNotice } from './FormNotice';

const BACK = cn('touch-area rounded-full text-xs text-lavender hover:underline', FOCUS_RING);

/**
 * Asks for a reset link. The answer is the same whether or not the email belongs to anyone, so
 * the page cannot be used to find out who has an account.
 */
export function ForgotPasswordForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim();
    const found = emailError(email);
    setError(found);
    setFormError(null);
    if (found) return inputRef.current?.focus();
    setLoading(true);
    const result = await requestPasswordReset({ email });
    setLoading(false);
    if (result.ok) setSentTo(email);
    else setFormError(result.error);
  }

  if (sentTo)
    return (
      <div>
        <FormNotice tone="info">
          If {sentTo} belongs to a Clento admin, a reset link is on its way. It works for 30
          minutes. Check your spam folder if it does not arrive.
        </FormNotice>
        <Link href="/login" className={BACK}>
          Back to sign in
        </Link>
      </div>
    );

  return (
    // post: sent before the page is interactive, the browser submits the form itself, and a GET
    // would put the email in the address, the history and the server logs.
    <form method="post" noValidate onSubmit={onSubmit} aria-label="Reset your password">
      {formError && <FormNotice>{formError}</FormNotice>}
      <Field label="Email" tone="dark" error={error}>
        {(p) => (
          <Input
            {...p}
            ref={inputRef}
            tone="dark"
            size="lg"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="Enter your work email"
            onChange={() => error && setError(undefined)}
          />
        )}
      </Field>
      <div className="mt-1.5 px-1.5">
        <Link href="/login" className={BACK}>
          Back to sign in
        </Link>
      </div>
      <Button type="submit" variant="accent" size="lg" loading={loading} className="mt-5 w-full">
        Email me a reset link
      </Button>
    </form>
  );
}
