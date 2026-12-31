'use client';

import { Fragment, useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { List, X } from '@phosphor-icons/react/ssr';
import { ThemeToggleRow } from '@/components/theme/ThemeToggle';
import { LogoSilver, Wordmark } from '@/components/brand/Logo';
import { useAccount } from '@/components/session/AccountProvider';
import { useLiveBadges } from '@/components/session/SessionProvider';
import { SIGN_IN_ENABLED } from '@/config/access';
import { useConfirmSignOut } from '@/components/session/SignOutConfirm';
import { NAV_ICON_SIZE, NAV_ICON_WEIGHT, NAV_SIGN_OUT, isActive } from '@/config/nav';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import type { NavBadges, NavItem } from '@/types/nav';
import { GROUP_LABEL, badgeFor, useNav } from './Rail';

const DRAWER_ID = 'mobile-nav';
/** Any part of the sheet in view counts as open. */
const SEEN = 0.01;

/*
 * Phones: the rail as a drawer, from the menu button in the top bar. The drawer is a sideways
 * scroller with two stops, open and closed (.nav-drawer in globals.css), so a finger can drag it
 * away; an observer closes the dialog once the sheet has left the screen.
 */
export function MobileNav({ badges: serverBadges }: { badges: NavBadges }) {
  const badges = useLiveBadges(serverBadges);
  const pathname = usePathname();
  const nav = useNav();
  const { user, home } = useAccount();
  const [signOut, signOutDialog] = useConfirmSignOut();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);

  function show() {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller || dialog.open) return;
    dialog.showModal();
    setOpen(true);
    // Start off screen, let that commit (two frames), then slide in.
    scroller.scrollTo({ left: scroller.scrollWidth, behavior: 'instant' });
    requestAnimationFrame(() => requestAnimationFrame(() => scroller.scrollTo({ left: 0 })));
  }

  const hide = () => scrollerRef.current?.scrollTo({ left: scrollerRef.current.scrollWidth });

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;
    let seen = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const ratio = entries[entries.length - 1].intersectionRatio;
        if (ratio >= SEEN) seen = true;
        else if (seen) {
          seen = false;
          dialog.close();
        }
      },
      { root: dialog, threshold: [SEEN, 1] },
    );
    observer.observe(sheet);
    // The dimming follows the finger.
    const dim = () => {
      const shown = 1 - scroller.scrollLeft / sheet.offsetWidth;
      dialog.style.setProperty('--drawer-shown', String(Math.min(1, Math.max(0, shown))));
    };
    scroller.addEventListener('scroll', dim, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', dim);
    };
  }, []);

  function onDialogClick(event: MouseEvent) {
    if (!sheetRef.current?.contains(event.target as Node)) hide();
  }

  const row = (item: NavItem) => {
    const active = isActive(pathname, item.href);
    const badge = badgeFor(item, badges) ?? 0;
    const Icon = item.icon;
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          onClick={hide}
          className={cn(
            'flex h-11 items-center gap-3 rounded-full px-4 text-[15px] font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky',
            active ? 'bg-page text-ink' : 'text-rail-text-open active:bg-rail-surface-2',
          )}
        >
          <Icon size={NAV_ICON_SIZE} weight={NAV_ICON_WEIGHT} aria-hidden className="shrink-0" />
          {item.label}
          {badge > 0 && (
            <span className="ml-auto rounded-full bg-sky px-2 text-[12px] leading-[18px] font-semibold text-black">
              {badge}
              <span className="sr-only"> need attention</span>
            </span>
          )}
        </Link>
      </li>
    );
  };

  const SignOutIcon = NAV_SIGN_OUT.icon;
  return (
    <>
      <button
        type="button"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={DRAWER_ID}
        onClick={show}
        className={cn(
          'hidden size-11 shrink-0 place-items-center rounded-full bg-ink text-on-ink phone:grid',
          FOCUS_RING,
        )}
      >
        <List size={20} weight="bold" aria-hidden />
      </button>
      <dialog
        ref={dialogRef}
        id={DRAWER_ID}
        aria-label="Menu"
        className="nav-drawer"
        onClick={onDialogClick}
        onCancel={(event) => {
          if (!event.cancelable) return;
          event.preventDefault();
          hide();
        }}
        onClose={() => setOpen(false)}
      >
        <div ref={scrollerRef} className="nav-drawer-scroller">
          <nav ref={sheetRef} aria-label="Main" className="nav-drawer-sheet">
            <div className="flex shrink-0 items-center gap-2.5 pb-3">
              <Link
                href={home.href}
                aria-label={`Clento, go to ${home.label}`}
                onClick={hide}
                className="flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky"
              >
                <LogoSilver />
                <Wordmark />
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={hide}
                className="ml-auto grid size-11 place-items-center rounded-full text-rail-text-open focus-visible:outline-2 focus-visible:outline-sky active:bg-rail-surface-2"
              >
                <X size={20} weight="bold" aria-hidden />
              </button>
            </div>
            {nav.middle.map((group, index) => (
              <Fragment key={group.label}>
                <p
                  id={`drawer-group-${index}`}
                  className={cn(
                    group.hideLabel ? 'sr-only' : cn('px-4 pb-2', index > 0 ? 'pt-6' : 'pt-1'),
                    GROUP_LABEL,
                  )}
                >
                  {group.label}
                </p>
                <ul aria-labelledby={`drawer-group-${index}`}>{group.items.map(row)}</ul>
              </Fragment>
            ))}
            <div className="mt-auto pt-4">
              <ul aria-label="Account">
                {nav.footer.map(row)}
                <li>
                  <ThemeToggleRow iconSize={NAV_ICON_SIZE} />
                </li>
              </ul>
              <div className="mt-2 flex items-center gap-3 rounded-full bg-rail-surface py-1 pr-1 pl-2">
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-[13px] font-bold text-black"
                >
                  {user?.initials}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[14px] leading-[18px] font-semibold text-white">
                    {user?.name}
                  </span>
                  <span className="text-[12px] leading-4 text-rail-text-open">{user?.role}</span>
                </span>
                {SIGN_IN_ENABLED && (
                  <button
                    type="button"
                    onClick={signOut}
                    aria-label={NAV_SIGN_OUT.label}
                    className="ml-auto grid size-11 shrink-0 place-items-center rounded-full text-rail-text-open focus-visible:outline-2 focus-visible:outline-sky active:bg-rail-surface-2"
                  >
                    <SignOutIcon size={20} weight={NAV_ICON_WEIGHT} aria-hidden />
                  </button>
                )}
              </div>
            </div>
          </nav>
        </div>
      </dialog>
      {signOutDialog}
    </>
  );
}
