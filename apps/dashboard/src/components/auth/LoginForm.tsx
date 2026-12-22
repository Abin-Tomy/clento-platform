'use client';

/*
 * Sign in (docs/routes/login-and-roles.md, Admin sign-in): email and password, then the
 * authenticator code (or a recovery code), or the authenticator set-up the first time. The
 * server actions keep every token in httpOnly cookies. In mock mode (no CLENTO_API_URL) the
 * first step goes straight to the dashboard.
 */

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeSlash } from '@phosphor-icons/react/ssr';
import { Button, IconButton } from '@/components/ui/Button';
import { clearBackGuard } from '@/components/session/backGuardMarker';
import { markTab } from '@/components/session/tabMarker';
import { Checkbox } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { signIn } from '@/lib/data/actions/auth';
import { emailError, safeNextPath, signInPasswordError } from '@/lib/data/authRules';
import { FOCUS_RING } from '@/lib/ui';
import { AuthenticatorSetupStep } from './AuthenticatorSetupStep';
import { CodeStep } from './CodeStep';
import { FormNotice } from './FormNotice';
import { SignInAlert, type SignInFailure } from './SignInAlert';

interface Errors {
  email?: string;
  password?: string;
}

type Step = 'password' | 'totp' | 'totp-setup';

/** Shown as the centred popup; every other failure stays a line on the form. */
const POPUP_CODES = new Set(['SIGN_IN_LOCKED']);

export function LoginForm({ next, expired = false }: { next?: string; expired?: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('password');
  // A new sign-in marks its own first dashboard page for the Back popup (BackGuard), and this tab
  // as signed in here, so the dashboard opens in it without asking again (TabSession).
  useEffect(() => {
    clearBackGuard();
    markTab();
  }, []);
  const [notice, setNotice] = useState<string | null>(
    expired ? 'Your session ended. Sign in again to carry on.' : null,
  );
  /** Too many attempts: the centred popup. */
  const [alert, setAlert] = useState<SignInFailure | null>(null);

  const restart = (failure: SignInFailure) => {
    setStep('password');
    if (POPUP_CODES.has(failure.code)) {
      setNotice(null);
      setAlert(failure);
    } else {
      setNotice(failure.message);
    }
  };

  const popup = <SignInAlert failure={alert} onClose={() => setAlert(null)} />;

  if (step === 'totp')
    return (
      <>
        <CodeStep next={next} onRestart={restart} />
        {popup}
      </>
    );
  if (step === 'totp-setup')
    return (
      <>
        <AuthenticatorSetupStep
          onRestart={restart}
          onDone={() => {
            router.replace(safeNextPath(next));
            router.refresh();
          }}
        />
        {popup}
      </>
    );
  return (
    <>
      <PasswordStep
        notice={notice}
        onLocked={setAlert}
        onNext={(result) => {
          setNotice(null);
          if (result === 'done') router.push('/overview');
          else setStep(result);
        }}
      />
      {popup}
    </>
  );
}

function PasswordStep({
  notice,
  onNext,
  onLocked,
}: {
  notice: string | null;
  onNext: (next: 'totp' | 'totp-setup' | 'done') => void;
  /** Too many attempts: the parent shows the popup. */
  onLocked: (failure: SignInFailure) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  function field(name: 'email' | 'password') {
    return formRef.current?.elements.namedItem(name) as HTMLInputElement | null;
  }

  function clearError(name: keyof Errors) {
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    const remember = data.get('remember') !== null;
    const found: Errors = { email: emailError(email), password: signInPasswordError(password) };
    setErrors(found);
    setFormError(null);

    // Move focus to the first invalid field.
    if (found.email) return field('email')?.focus();
    if (found.password) return field('password')?.focus();

    setLoading(true);
    const result = await signIn({ email, password, remember });
    if (result.ok) return onNext(result.value);
    setLoading(false);
    if (POPUP_CODES.has(result.code)) {
      return onLocked({
        code: result.code,
        message: result.error,
        retryAfterSeconds: result.retryAfterSeconds,
      });
    }
    // Wrong password and every other answer: a line above the form, as before.
    setFormError(result.error);
    if (result.code === 'INVALID_CREDENTIALS') field('password')?.select();
  }

  return (
    // post: sent before the page is interactive, the browser submits the form itself, and a GET
    // would put the password in the address, the history and the server logs.
    <form method="post" ref={formRef} noValidate onSubmit={onSubmit} aria-label="Sign in">
      {notice && <FormNotice tone="info">{notice}</FormNotice>}
      {formError && <FormNotice>{formError}</FormNotice>}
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
        {/* Keeps the session for 7 days instead of 12 hours. */}
        <Checkbox tone="dark" name="remember" label="Remember me" />
        <Link
          href="/forgot-password"
          className={cn(
            'touch-area rounded-full text-xs text-lavender hover:underline',
            FOCUS_RING,
          )}
        >
          Forgot password?
        </Link>
      </div>

      <Button type="submit" variant="accent" size="lg" loading={loading} className="mt-5 w-full">
        Sign in
      </Button>
    </form>
  );
}
