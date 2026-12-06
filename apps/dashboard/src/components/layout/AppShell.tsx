'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { setRailOpen, useRailOpen } from '@/lib/rail-state';
import { SessionProvider } from '@/components/session/SessionProvider';
import type { NavBadges } from '@/types/nav';
import type { SessionBaseline } from '@/types/session';
import { Rail } from './Rail';

interface AppShellProps {
  children: ReactNode;
  /** Rendered on the server and passed in, so it stays a server component. */
  topbar: ReactNode;
  /** Rail badge counts from getNavBadges(). */
  badges: NavBadges;
  /** Baseline for in-memory changes (packing, stock adjustments). */
  session: SessionBaseline;
}

/*
 * Page frame: fixed rail on the left, scrolling content on the right.
 * Content margin = rail width + inset (14px) + measured gap (18px open, 20px closed), and
 * follows the rail state. Top and right offsets come from --content-top and --content-right.
 */
export function AppShell({ children, topbar, badges, session }: AppShellProps) {
  const open = useRailOpen();
  const [animate, setAnimate] = useState(false);

  function toggle() {
    setAnimate(true);
    setRailOpen(!open);
  }

  return (
    <SessionProvider baseline={session}>
      <div data-scroll-root className="page-glow h-screen overflow-y-auto">
        <Rail badges={badges} open={open} onToggle={toggle} animate={animate} />
        <div
          className={cn(
            'pt-[var(--content-top)] pr-[var(--content-right)] pb-8',
            open
              ? 'ml-[calc(var(--spacing-rail-open)_+_var(--rail-inset)_+_var(--content-gap-open))]'
              : 'ml-[calc(var(--spacing-rail)_+_var(--rail-inset)_+_var(--content-gap-closed))]',
            animate &&
              'transition-[margin-left] duration-200 ease-out motion-reduce:transition-none',
          )}
        >
          <div className="relative">
            <div className="absolute top-0 right-0 z-10">{topbar}</div>
            <main>{children}</main>
          </div>
        </div>
      </div>
    </SessionProvider>
  );
}
