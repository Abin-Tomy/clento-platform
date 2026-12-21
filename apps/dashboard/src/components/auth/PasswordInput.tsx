'use client';

import { useState, type Ref } from 'react';
import { Eye, EyeSlash } from '@phosphor-icons/react/ssr';
import { IconButton } from '@/components/ui/Button';
import type { FieldControlProps } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';

/** A password box on the dark sign-in panel, with a show and hide button. */
export function PasswordInput({
  control,
  name,
  autoComplete,
  placeholder,
  inputRef,
  onChange,
}: {
  control: FieldControlProps;
  name: string;
  autoComplete: 'current-password' | 'new-password';
  placeholder: string;
  inputRef?: Ref<HTMLInputElement>;
  onChange?: () => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <Input
      {...control}
      ref={inputRef}
      tone="dark"
      size="lg"
      type={show ? 'text' : 'password'}
      name={name}
      autoComplete={autoComplete}
      placeholder={placeholder}
      onChange={onChange}
      suffix={
        <IconButton
          icon={show ? EyeSlash : Eye}
          variant="ghost-dark"
          aria-label={show ? 'Hide password' : 'Show password'}
          onClick={() => setShow((v) => !v)}
        />
      }
    />
  );
}
