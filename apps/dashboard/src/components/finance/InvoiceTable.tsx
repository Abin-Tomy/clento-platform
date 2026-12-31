'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useSession } from '@/components/session/SessionProvider';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { cn } from '@/lib/cn';
import { formatDate, formatINR } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';
import type { Invoice, InvoiceStatus } from '@/types/finance';
import { DraftInvoice } from './DraftInvoice';

const STATUS: Record<InvoiceStatus, { label: string; variant: ChipVariant }> = {
  pending: { label: 'Pending', variant: 'neutral' },
  overdue: { label: 'Overdue', variant: 'dark' },
  paid: { label: 'Paid', variant: 'accent' },
  draft: { label: 'Draft', variant: 'neutral' },
};

const NUMBER_LINK = cn(
  'rounded-sm font-bold whitespace-nowrap hover:underline hover:underline-offset-2',
  FOCUS_RING,
);

/**
 * Invoices: the same records as the order page and Customers timeline. An order's invoice opens
 * the order it is for; a draft opens in a dialog. card (17-finance): the latest few in a
 * half-width card. page: the full list, with the order and the invoice date.
 */
export function InvoiceTable({
  invoices,
  caption,
  layout = 'card',
  empty,
  className,
}: {
  invoices: Invoice[];
  caption: string;
  layout?: 'card' | 'page';
  empty?: ReactNode;
  className?: string;
}) {
  const { freshId } = useSession();
  const [draft, setDraft] = useState<Invoice | null>(null);
  const page = layout === 'page';

  const columns: DataTableColumn<Invoice>[] = [
    {
      key: 'number',
      header: 'Invoice',
      width: page ? '14%' : undefined,
      render: (i) =>
        i.orderId === null ? (
          <button type="button" onClick={() => setDraft(i)} className={NUMBER_LINK}>
            {i.number}
          </button>
        ) : (
          <Link href={`/orders/${i.orderId}`} className={NUMBER_LINK}>
            {i.number}
          </Link>
        ),
    },
    {
      key: 'customerName',
      phone: 'plain',
      header: 'Customer',
      render: (i) => <span className={cn(page && 'whitespace-nowrap')}>{i.customerName}</span>,
    },
    ...(page
      ? [
          {
            key: 'order',
            hideBelow: 680 as const,
            header: 'Order',
            width: '12%',
            render: (i: Invoice) =>
              i.orderId === null ? (
                <span className="text-muted">None</span>
              ) : (
                <span className="tabular-nums">#{i.orderId}</span>
              ),
          },
          {
            key: 'issued',
            header: 'Date',
            width: '13%',
            render: (i: Invoice) => (
              <span className="whitespace-nowrap">{formatDate(i.issuedDate)}</span>
            ),
          },
        ]
      : []),
    ...(page ? [] : [amountColumn]),
    {
      key: 'dueDate',
      phone: 'field',
      header: 'Due',
      width: page ? '13%' : undefined,
      render: (i) => (
        <span className="whitespace-nowrap">{formatDate(i.dueDate, page ? 'full' : 'day')}</span>
      ),
    },
    {
      key: 'status',
      phone: 'end',
      header: 'Status',
      width: page ? '13%' : undefined,
      render: (i) => (
        <Chip dot variant={STATUS[i.status].variant}>
          {STATUS[i.status].label}
        </Chip>
      ),
    },
    ...(page ? [amountColumn] : []),
  ];

  return (
    <>
      <DataTable
        fill={page}
        columns={columns}
        rows={invoices}
        getRowId={(i) => i.number}
        freshId={freshId}
        caption={caption}
        empty={empty}
        rowSize="tight"
        minWidth={page ? 'min-w-[560px]' : 'min-w-[400px]'}
        className={className}
      />
      <DraftInvoice draft={draft} onClose={() => setDraft(null)} />
    </>
  );
}

const amountColumn: DataTableColumn<Invoice> = {
  key: 'amount',
  phone: 'aside',
  header: 'Amount',
  numeric: true,
  render: (i) => formatINR(i.amount),
};
