'use client';

import { useOptimistic, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Tabs } from '@/components/ui/Tabs';

export interface SectionTab {
  value: string;
  label: string;
  count?: number;
}

/**
 * The sections of one page (Vendors: details, goods received, purchase orders), bound to one URL
 * param. Each section has filters of its own, so moving to another starts it clean: every other
 * param is dropped. The first tab is the default and stays out of the URL.
 */
export function SectionTabs({
  param,
  items,
  value,
  'aria-label': ariaLabel,
  className,
}: {
  param: string;
  items: SectionTab[];
  value: string;
  'aria-label': string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(value);

  return (
    <Tabs
      variant="pill"
      aria-label={ariaLabel}
      className={className}
      value={selected}
      onValueChange={(next, source) => {
        if (next === selected) return;
        const href = next === items[0].value ? pathname : `${pathname}?${param}=${next}`;
        startTransition(() => {
          setSelected(next);
          if (source === 'arrow') router.replace(href, { scroll: false });
          else router.push(href, { scroll: false });
        });
      }}
      items={items.map((i) => ({ id: i.value, label: i.label, count: i.count }))}
    />
  );
}
