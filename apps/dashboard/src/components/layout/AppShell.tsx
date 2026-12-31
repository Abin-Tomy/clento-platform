'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { setRailOpen, useRailOpen } from '@/lib/rail-state';
import { SIGN_IN_ENABLED } from '@/config/access';
import { BackGuard } from '@/components/session/BackGuard';
import { AreaGuard, ViewAsPill } from '@/components/session/ViewAs';
import type { NavBadges } from '@/types/nav';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { MobileNav } from './MobileNav';
import { Rail } from './Rail';

interface AppShellProps {
  children: ReactNode;
  /** Rendered on the server and passed in, so it stays a server component. */
  topbar: ReactNode;
  /** Rail badge counts from getNavBadges(). */
  badges: NavBadges;
}

/*
 * Fixed shell (step 14): the document never scrolls. The rail stays on the left; the content
 * column is one ScrollArea that is exactly the viewport's height. Pages fill it with a
 * PageFrame, so it only scrolls as a fallback when a page's fixed parts and minimum card
 * heights do not fit (short viewports). The topbar sits inside it at the top right, over the
 * page's breadcrumb row, so in that fallback it scrolls away with the page header instead of
 * covering content.
 * Left offset = rail width + inset (14px) + measured gap (18px open, 20px closed). The right
 * padding leaves 6px for the slim scrollbar's stable gutter, so content still ends 28px from
 * the window edge.
 *
 * Phones (the phone: variant): no rail and no inner scrolling. The document scrolls, the topbar
 * sticks to the top with the menu button in it (MobileNav), and every height below is natural.
 */
export function AppShell({ children, topbar, badges }: AppShellProps) {
  const open = useRailOpen();
  const [animate, setAnimate] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const topbarRef = useRef<HTMLDivElement>(null);

  // --topbar-w: the topbar's width, so the breadcrumb row (PageHeader) stops short of it and
  // truncates instead of running under it. The search pill flexes and collapses, so measure.
  useEffect(() => {
    const content = contentRef.current;
    const bar = topbarRef.current;
    if (!content || !bar) return;
    const sync = () => content.style.setProperty('--topbar-w', `${bar.offsetWidth}px`);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  function toggle() {
    setAnimate(true);
    setRailOpen(!open);
  }

  return (
    <>
      <div className="page-glow flex h-dvh overflow-hidden phone:block phone:h-auto phone:min-h-dvh phone:overflow-visible phone:bg-page phone:bg-none">
        <Rail badges={badges} open={open} onToggle={toggle} animate={animate} />
        {/*
          The left margin and its transition sit on this wrapper, not on the ScrollArea: the
          .scroll-area rule sets its own transition (the scrollbar fade) outside Tailwind's
          layers, which overrode the margin transition, so the page used to jump to its new
          width. Same duration and curve as the rail's width (Rail.tsx), so the page eases into
          its new width together with the rail.
        */}
        <div
          className={cn(
            'h-full min-w-0 flex-1 phone:ml-0 phone:h-auto',
            open
              ? 'ml-[calc(var(--spacing-rail-open)_+_var(--rail-inset)_+_var(--content-gap-open))]'
              : 'ml-[calc(var(--spacing-rail)_+_var(--rail-inset)_+_var(--content-gap-closed))]',
            animate &&
              'transition-[margin-left] duration-[400ms] ease-glide motion-reduce:transition-none',
          )}
        >
          <ScrollArea
            data-scroll-root
            className="h-full pt-[var(--content-top)] pr-[calc(var(--content-right)-6px)] phone:h-auto phone:overflow-visible phone:pr-[max(16px,env(safe-area-inset-right))] phone:pb-[max(24px,env(safe-area-inset-bottom))] phone:pl-[max(16px,env(safe-area-inset-left))]"
          >
            <div
              ref={contentRef}
              className="@container/content relative mx-auto h-full max-w-[2160px]"
            >
              <div
                ref={topbarRef}
                className="absolute top-0 right-0 z-10 phone:sticky phone:z-20 phone:-mx-4 phone:flex phone:items-center phone:justify-between phone:border-b phone:border-line-soft phone:bg-page phone:px-4 phone:pt-[calc(8px+env(safe-area-inset-top))] phone:pb-2"
              >
                <MobileNav badges={badges} />
                {topbar}
              </div>
              <main className="h-full phone:h-auto">
                {/* Phones: under the top bar, which has no room for it. */}
                <ViewAsPill className="mt-3 hidden phone:flex" />
                <AreaGuard>{children}</AreaGuard>
              </main>
            </div>
          </ScrollArea>
        </div>
      </div>
      {SIGN_IN_ENABLED && <BackGuard />}
    </>
  );
}
