import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * A line above a form on the dark sign-in panel: an error from the server (read out at once) or
 * information such as "Your session ended".
 */
export function FormNotice({
  tone = 'error',
  children,
}: {
  tone?: 'error' | 'info';
  children: ReactNode;
}) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'mb-5 rounded-2xl bg-white/10 px-5 py-3.5 text-[13px] leading-[18px]',
        tone === 'error' ? 'text-status-red-light' : 'text-white/80',
      )}
    >
      {children}
    </p>
  );
}
