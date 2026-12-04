'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { setRailOpen, useRailOpen } from '@/lib/rail-state';
import { Rail } from './Rail';

interface AppShellProps {
  children: ReactNode;
  /** Rendered on the server and passed in, so it stays a server component. */
  topbar: ReactNode;
}

/*
 * Page frame: fixed rail on the left, scrolling content on the right.
 * Content margin = rail width + inset (14px) + 20px gap, and follows the rail state.
 */
export function AppShell({ children, topbar }: AppShellProps) {
  const open = useRailOpen();
  const [animate, setAnimate] = useState(false);

  function toggle() {
    setAnimate(true);
    setRailOpen(!open);
  }

  return (
    <div data-scroll-root className="page-glow h-screen overflow-y-auto">
      <Rail open={open} onToggle={toggle} animate={animate} />
      <div
        className={cn(
          'pt-6 pr-8 pb-8',
          open
            ? 'ml-[calc(var(--spacing-rail-open)_+_var(--rail-inset)_+_20px)]'
            : 'ml-[calc(var(--spacing-rail)_+_var(--rail-inset)_+_20px)]',
          animate && 'transition-[margin-left] duration-200 ease-out motion-reduce:transition-none',
        )}
      >
        <div className="relative">
          <div className="absolute top-0 right-0 z-10">{topbar}</div>
          <main>{children}</main>
        </div>
      </div>
    </div>
  );
}
