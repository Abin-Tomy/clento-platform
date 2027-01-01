'use client';

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import type { Icon } from '@phosphor-icons/react';
import {
  CalendarCheck,
  FileText,
  Headset,
  MagnifyingGlass,
  Package,
  Tray,
  Truck,
  UserCircle,
  UsersThree,
  Wallet,
} from '@phosphor-icons/react/ssr';
import { useCanOpen } from '@/components/session/PageLink';
import { useLiveAvailability, useSession } from '@/components/session/SessionProvider';
import { Modal } from '@/components/ui/Modal';
import { ModalPresence } from '@/components/ui/Presence';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import { SEARCH_GROUP_LABELS, searchIndex, withSessionSearch } from '@/lib/data/search';
import type { SearchGroup, SearchIndex, SearchResult } from '@/types/search';

const QuickSearchContext = createContext<(() => void) | null>(null);

const SOURCES = ['orders', 'customers', 'products'];

/** Names only what this person's role lets them find. */
export function useSearchLabel(): string {
  const canOpen = useCanOpen();
  const open = SOURCES.filter((s) => canOpen(`/${s}`));
  return open.length > 0 ? `Search ${open.join(', ')}` : 'Search';
}

/** Opens quick search. Needs a QuickSearchProvider above (the admin layout has one). */
export function useQuickSearch() {
  const open = useContext(QuickSearchContext);
  if (!open) throw new Error('useQuickSearch must be used inside <QuickSearchProvider>');
  return open;
}

/** True for Ctrl+K and, on a Mac, Cmd+K. */
const isShortcut = (event: globalThis.KeyboardEvent) =>
  (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k';

/**
 * Quick search (19). Ctrl+K or Cmd+K anywhere toggles it, also while typing in a field: a plain
 * "k" types as usual. The listener is added after hydration, so the server HTML is unaffected.
 */
export function QuickSearchProvider({
  index,
  children,
}: {
  index: SearchIndex;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (!isShortcut(event) || event.repeat) return;
      event.preventDefault();
      setOpen((o) => !o);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <QuickSearchContext.Provider value={() => setOpen(true)}>
      {children}
      <ModalPresence open={open}>
        <QuickSearchDialog index={index} onClose={() => setOpen(false)} />
      </ModalPresence>
    </QuickSearchContext.Provider>
  );
}

/** Each action carries its section's icon from the rail. */
const ACTION_ICONS: Record<string, Icon> = {
  'action-booking': CalendarCheck,
  'action-order': Tray,
  'action-customer': UserCircle,
  'action-product': Package,
  'action-contract': FileText,
  'action-ticket': Headset,
  'action-staff': UsersThree,
  'action-invoice': Wallet,
  'action-receipt': Truck,
};

function QuickSearchDialog({ index, onClose }: { index: SearchIndex; onClose: () => void }) {
  const router = useRouter();
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const [query, setQuery] = useState('');
  const { changes } = useSession();
  const canOpen = useCanOpen();
  const label = useSearchLabel();
  const stock = useLiveAvailability();
  const live = useMemo(() => withSessionSearch(index, changes, stock), [index, changes, stock]);
  const results = searchIndex(live, query, canOpen);
  const [activeId, setActiveId] = useState<string | null>(null);
  // The first result is active until the user moves; a stale id (query changed) falls back too.
  const active = results.find((r) => r.id === activeId) ?? results[0];
  const optionId = (r: SearchResult) => `${baseId}-opt-${r.id}`;

  function go(result: SearchResult | undefined) {
    if (!result) return;
    onClose();
    router.push(result.href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const at = active ? results.indexOf(active) : -1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = results[(at + step + results.length) % results.length];
      setActiveId(next.id);
      document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      go(active);
    } else if (event.key === 'Tab') {
      // The input is the only stop: Tab stays in the dialog.
      event.preventDefault();
    }
  }

  const groups = (['products', 'customers', 'orders', 'actions'] as SearchGroup[])
    .map((g) => ({ group: g, items: results.filter((r) => r.group === g) }))
    .filter((g) => g.items.length > 0);
  const noMatches = query.trim() !== '' && results.every((r) => r.group === 'actions');

  return (
    <Modal
      open
      onClose={onClose}
      title="Quick search"
      description="Search products, customers and orders, or pick an action."
      header="hidden"
      padding="none"
      placement="top"
      backdrop="clear"
      maxWidth={520}
      className="overflow-hidden"
    >
      {/* 19: 48px input row, 28px inset, 18px text, Esc key chip. */}
      <div className="flex h-12 items-center gap-2.5 border-b border-line px-7 phone:px-4 touch:h-14">
        <MagnifyingGlass size={20} weight="duotone" aria-hidden className="shrink-0" />
        <input
          autoFocus
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={active ? optionId(active) : undefined}
          aria-label={label}
          placeholder={label}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveId(null);
          }}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-[18px] outline-none placeholder:text-muted"
        />
        <kbd className="rounded-full bg-silver-soft px-[7px] font-sans text-[11px] leading-[17px] text-muted phone:hidden">
          Esc
        </kbd>
        <button
          type="button"
          onClick={onClose}
          className={cn(
            'hidden h-11 shrink-0 rounded-full px-2 text-[14px] font-semibold phone:block',
            FOCUS_RING,
          )}
        >
          Cancel
        </button>
      </div>
      <div
        id={listboxId}
        role="listbox"
        aria-label="Results"
        className="max-h-[min(440px,calc(100vh-24vh-48px))] overflow-y-auto px-2 pb-3.5 phone:max-h-[calc(100dvh-80px)] phone:overscroll-contain"
      >
        {noMatches && (
          <p role="presentation" className="px-2.5 pt-3.5 text-xs text-muted">
            No products, customers or orders match &quot;{query.trim()}&quot;.
          </p>
        )}
        {groups.map(({ group, items }) => {
          const labelId = `${baseId}-group-${group}`;
          return (
            <div key={group} role="group" aria-labelledby={labelId}>
              <p
                id={labelId}
                role="presentation"
                className="px-2.5 pt-3.5 pb-1.5 text-[11px] font-medium text-muted"
              >
                {SEARCH_GROUP_LABELS[group]}
              </p>
              {items.map((r) => {
                const isActive = r.id === active?.id;
                const ActionIcon = ACTION_ICONS[r.id] ?? (group === 'orders' ? Tray : undefined);
                return (
                  <div
                    key={r.id}
                    id={optionId(r)}
                    role="option"
                    aria-selected={isActive}
                    onMouseMove={() => setActiveId(r.id)}
                    onClick={() => go(r)}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-2xl px-2.5',
                      group === 'actions' ? 'h-9 touch:h-12' : 'h-14',
                      isActive && 'bg-chip',
                    )}
                  >
                    {ActionIcon ? (
                      <ActionIcon size={18} weight="duotone" aria-hidden className="shrink-0" />
                    ) : r.initials !== undefined ? (
                      <span
                        aria-hidden
                        className="grid size-[38px] shrink-0 place-items-center rounded-full bg-surface text-xs font-bold"
                      >
                        {r.initials}
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block truncate text-[13px]',
                          group === 'actions' ? 'font-medium' : 'font-semibold',
                        )}
                      >
                        {r.label}
                      </span>
                      {r.detail && (
                        <span className="block truncate text-[11px] text-muted">{r.detail}</span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
