'use client';

import { useMemo } from 'react';
import { useSession } from '@/components/session/SessionProvider';
import { mergeInvoices } from '@/lib/data/invoiceRules';
import type { Invoice } from '@/types/finance';
import { InvoiceTable } from './InvoiceTable';

/** The stored invoices with this session's drafts and the invoices of its orders. */
export function useLiveInvoices(stored: Invoice[], termsDays: number): Invoice[] {
  const { changes } = useSession();
  return useMemo(
    () => mergeInvoices(stored, changes.invoices, changes.orders, termsDays),
    [stored, changes.invoices, changes.orders, termsDays],
  );
}

/** The latest few invoices on Finance (17). */
export function LatestInvoices({
  invoices,
  termsDays,
  className,
}: {
  invoices: Invoice[];
  termsDays: number;
  className?: string;
}) {
  const live = useLiveInvoices(invoices, termsDays);
  return (
    <InvoiceTable
      invoices={live.slice(0, invoices.length)}
      caption="Latest invoices"
      className={className}
    />
  );
}
