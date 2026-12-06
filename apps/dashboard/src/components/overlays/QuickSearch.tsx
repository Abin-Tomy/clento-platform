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
import { CalendarCheck, MagnifyingGlass, Plus, Tray } from '@phosphor-icons/react/ssr';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { SEARCH_GROUP_LABELS, searchIndex } from '@/lib/data/search';
import type { SearchGroup, SearchIndex, SearchResult } from '@/types/search';

const QuickSearchContext = createContext<(() => void) | null>(null);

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
      {open && <QuickSearchDialog index={index} onClose={() => setOpen(false)} />}
    </QuickSearchContext.Provider>
  );
}

const ACTION_ICONS: Record<string, Icon> = {
  'action-create-product': Plus,
  'action-new-booking': CalendarCheck,
};

function QuickSearchDialog({ index, onClose }: { index: SearchIndex; onClose: () => void }) {
  const router = useRouter();
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchIndex(index, query), [index, query]);
  const selectable = results.filter((r) => !r.disabled);
  const [activeId, setActiveId] = useState<string | null>(null);
  // The first result is active until the user moves; a stale id (query changed) falls back too.
  const active = selectable.find((r) => r.id === activeId) ?? selectable[0];
  const optionId = (r: SearchResult) => `${baseId}-opt-${r.id}`;

  function go(result: SearchResult | undefined) {
    if (!result || result.disabled || !result.href) return;
    onClose();
    router.push(result.href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const at = active ? selectable.indexOf(active) : -1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (selectable.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = selectable[(at + step + selectable.length) % selectable.length];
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
      <div className="flex h-12 items-center gap-2.5 border-b border-line px-7">
        <MagnifyingGlass size={20} weight="duotone" aria-hidden className="shrink-0" />
        <input
          autoFocus
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={active ? optionId(active) : undefined}
          aria-label="Search products, customers and orders"
          placeholder="Search products, customers, orders"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveId(null);
          }}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-[18px] outline-none placeholder:text-muted"
        />
        <kbd className="rounded-full bg-cream px-[7px] font-sans text-[11px] leading-[17px] text-muted">
          Esc
        </kbd>
      </div>
      <div
        id={listboxId}
        role="listbox"
        aria-label="Results"
        className="max-h-[min(440px,calc(100vh-24vh-48px))] overflow-y-auto px-2 pb-3.5"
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
                    aria-disabled={r.disabled || undefined}
                    onMouseMove={() => !r.disabled && setActiveId(r.id)}
                    onClick={() => go(r)}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl px-2.5',
                      group === 'actions' ? 'h-8' : 'h-14',
                      isActive && 'bg-chip',
                      r.disabled ? 'cursor-not-allowed text-muted' : 'cursor-pointer',
                    )}
                  >
                    {ActionIcon ? (
                      <ActionIcon
                        size={18}
                        weight={ActionIcon === Plus ? 'bold' : 'duotone'}
                        aria-hidden
                        className="shrink-0"
                      />
                    ) : r.initials !== undefined ? (
                      <span
                        aria-hidden
                        className="grid size-[38px] shrink-0 place-items-center rounded-full bg-white text-xs font-bold"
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
                        {r.disabled && <span className="sr-only"> (not available yet)</span>}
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
