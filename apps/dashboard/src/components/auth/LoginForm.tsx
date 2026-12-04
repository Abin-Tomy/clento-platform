'use client';

/*
 * MOCK SIGN-IN. Nothing is sent or stored: no request, no cookie, no localStorage.
 * The form validates locally, shows the loading state for ~600ms, then routes to /overview.
 */

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeSlash } from '@phosphor-icons/react/ssr';
import { Button, IconButton } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MOCK_DELAY_MS = 600;

interface Errors {
  email?: string;
  password?: string;
}

function validate(email: string, password: string): Errors {
  const errors: Errors = {};
  if (!email) errors.email = 'Enter your work email.';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email, like name@company.com.';
  if (!password) errors.password = 'Enter your password.';
  else if (password.length < MIN_PASSWORD)
    errors.password = `Password must be at least ${MIN_PASSWORD} characters.`;
  return errors;
}

export function LoginForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  function field(name: 'email' | 'password') {
    return formRef.current?.elements.namedItem(name) as HTMLInputElement | null;
  }

  function clearError(name: keyof Errors) {
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    const next = validate(email, password);
    setErrors(next);

    // Move focus to the first invalid field.
    if (next.email) return field('email')?.focus();
    if (next.password) return field('password')?.focus();

    setLoading(true);
    // TODO(auth): replace this timeout with the real sign-in API call (email, password,
    // remember). Handle its errors here and only route on success.
    setTimeout(() => router.push('/overview'), MOCK_DELAY_MS);
  }

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} aria-label="Sign in">
      <div>
        <Field label="Email" tone="dark" error={errors.email}>
          {(p) => (
            <Input
              {...p}
              tone="dark"
              size="lg"
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder="Enter your work email"
              onChange={() => clearError('email')}
            />
          )}
        </Field>
        <Field label="Password" tone="dark" error={errors.password}>
          {(p) => (
            <Input
              {...p}
              tone="dark"
              size="lg"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              onChange={() => clearError('password')}
              suffix={
                <IconButton
                  icon={showPassword ? EyeSlash : Eye}
                  variant="ghost-dark"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                />
              }
            />
          )}
        </Field>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-4 px-1.5">
        {/* Mock: the value is read by nothing yet and never stored. */}
        <Checkbox tone="dark" name="remember" label="Remember me" />
        {/* TODO(auth): open the password reset flow. No route exists yet, so this does nothing. */}
        <button
          type="button"
          className={cn('rounded-full text-xs text-lavender hover:underline', FOCUS_RING)}
        >
          Forgot password?
        </button>
      </div>

      <Button type="submit" variant="accent" size="lg" loading={loading} className="mt-5 w-full">
        Sign in
      </Button>
    </form>
  );
}
