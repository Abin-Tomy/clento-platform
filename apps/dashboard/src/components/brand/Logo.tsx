import { cn } from '@/lib/cn';

/*
 * Clento logo. Placeholder mark (a "c" in a 44px circle) until the real SVG arrives:
 * swap the contents of LogoMark here and every use (rail, login) follows.
 */

/** on-dark: white circle, ink letter (rail). on-light: ink circle, white letter (login). */
export type LogoTone = 'on-dark' | 'on-light';

export function LogoMark({ tone = 'on-dark', className }: { tone?: LogoTone; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full text-[20px] leading-none font-extrabold',
        tone === 'on-dark' ? 'bg-white text-ink' : 'bg-ink text-white',
        className,
      )}
    >
      c
    </span>
  );
}

export function Wordmark({ tone = 'on-dark', className }: { tone?: LogoTone; className?: string }) {
  return (
    <span
      className={cn(
        'text-[22px] font-bold tracking-[-0.02em]',
        tone === 'on-dark' ? 'text-white' : 'text-ink',
        className,
      )}
    >
      Clento
    </span>
  );
}

/** Mark + wordmark, 10px apart. */
export function Logo({ tone = 'on-dark', className }: { tone?: LogoTone; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark tone={tone} />
      <Wordmark tone={tone} />
    </span>
  );
}
