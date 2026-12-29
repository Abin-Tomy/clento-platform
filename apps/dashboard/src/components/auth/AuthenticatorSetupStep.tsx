'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Copy } from '@phosphor-icons/react/ssr';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { confirmAuthenticatorSetup, startAuthenticatorSetup } from '@/lib/data/actions/auth';
import { totpError } from '@/lib/data/authRules';
import { FOCUS_RING } from '@/lib/ui';
import type { AuthenticatorSetup } from '@/types/actions';
import { FormNotice } from './FormNotice';
import type { SignInFailure } from './SignInAlert';

const RESTART_CODES = new Set(['CHALLENGE_INVALID', 'SIGN_IN_LOCKED', 'ACCOUNT_DISABLED']);

/**
 * First sign-in (after an invite, or after an Owner reset their two-step sign-in): scan the QR
 * code (or type the secret) into an authenticator app, confirm with its first code, then save the
 * ten recovery codes, which are shown only once. onDone opens the dashboard.
 */
export function AuthenticatorSetupStep({
  onRestart,
  onDone,
}: {
  onRestart: (failure: SignInFailure) => void;
  onDone: () => void;
}) {
  const [setup, setSetup] = useState<AuthenticatorSetup | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // Once per mount: each call makes a new secret and the old one stops working.
    if (started.current) return;
    started.current = true;
    void startAuthenticatorSetup().then((result) => {
      if (result.ok) setSetup(result.value);
      else
        onRestart({
          code: result.code,
          message: result.error,
          retryAfterSeconds: result.retryAfterSeconds,
        });
    });
  }, [onRestart]);

  if (recoveryCodes) return <RecoveryCodes codes={recoveryCodes} onDone={onDone} />;
  if (!setup)
    return (
      <p role="status" className="text-sm text-white/65">
        Preparing your authenticator…
      </p>
    );
  return <ConfirmSetup setup={setup} onRestart={onRestart} onConfirmed={setRecoveryCodes} />;
}

function ConfirmSetup({
  setup,
  onRestart,
  onConfirmed,
}: {
  setup: AuthenticatorSetup;
  onRestart: (failure: SignInFailure) => void;
  onConfirmed: (codes: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const code = String(new FormData(event.currentTarget).get('code') ?? '');
    const found = totpError(code);
    setError(found);
    if (found) return inputRef.current?.focus();
    setLoading(true);
    const result = await confirmAuthenticatorSetup({ code });
    setLoading(false);
    if (result.ok) return onConfirmed(result.value);
    if (RESTART_CODES.has(result.code))
      return onRestart({
        code: result.code,
        message: result.error,
        retryAfterSeconds: result.retryAfterSeconds,
      });
    setError(result.error);
    inputRef.current?.select();
  }

  return (
    <form noValidate onSubmit={onSubmit} aria-label="Set up two-step sign-in">
      <FormNotice tone="info">
        Every sign-in needs a code from an authenticator app (Google Authenticator, Microsoft
        Authenticator or similar). Scan this code with the app, then enter the 6-digit code it
        shows.
      </FormNotice>
      <div className="mb-5 flex items-center gap-4">
        {/* A PNG data URL made on the server from the API's otpauth link. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={setup.qrDataUrl}
          alt="QR code for your authenticator app"
          width={128}
          height={128}
          className="size-32 shrink-0 rounded-xl bg-white p-1.5"
        />
        <div className="min-w-0 text-[12px] leading-[17px] text-white/65">
          Can&apos;t scan it? Enter this key in the app instead:
          <code className="mt-1.5 block font-mono text-[13px] break-all text-white select-all">
            {setup.secret.replace(/(.{4})/g, '$1 ').trim()}
          </code>
        </div>
      </div>
      <Field label="Code from the app" tone="dark" error={error}>
        {(p) => (
          <Input
            {...p}
            ref={inputRef}
            tone="dark"
            size="lg"
            name="code"
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={7}
            placeholder="123456"
            onChange={() => error && setError(undefined)}
          />
        )}
      </Field>
      <Button type="submit" variant="accent" size="lg" loading={loading} className="mt-5 w-full">
        Confirm and sign in
      </Button>
    </form>
  );
}

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopied(true);
    } catch {
      // Clipboard refused (permissions or an insecure page): the codes stay selectable.
    }
  }

  return (
    <div>
      <FormNotice tone="info">
        You are signed in. Save these recovery codes somewhere safe: each one signs you in once if
        you lose your phone. They are not shown again.
      </FormNotice>
      <ul
        aria-label="Recovery codes"
        className="mb-4 grid grid-cols-2 gap-x-6 gap-y-2 rounded-2xl bg-white/10 px-5 py-4 font-mono text-[14px] text-white select-all"
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-4 px-1.5">
        <button
          type="button"
          onClick={copy}
          className={cn(
            'touch-area inline-flex items-center gap-1.5 rounded-full text-xs text-sky hover:underline',
            FOCUS_RING,
          )}
        >
          {copied ? (
            <Check size={14} weight="bold" aria-hidden />
          ) : (
            <Copy size={14} weight="duotone" aria-hidden />
          )}
          {copied ? 'Copied' : 'Copy codes'}
        </button>
        <Checkbox
          tone="dark"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
          label="I have saved them"
        />
      </div>
      <Button variant="accent" size="lg" disabled={!saved} onClick={onDone} className="mt-5 w-full">
        Continue to the dashboard
      </Button>
    </div>
  );
}
