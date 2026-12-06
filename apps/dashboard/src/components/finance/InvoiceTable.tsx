import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { formatDate, formatINR } from '@/lib/format';
import type { Invoice } from '@/types/finance';
import type { PaymentStatus } from '@/types/order';

const STATUS: Record<PaymentStatus, { label: string; variant: ChipVariant }> = {
  pending: { label: 'Pending', variant: 'neutral' },
  overdue: { label: 'Overdue', variant: 'dark' },
  paid: { label: 'Paid', variant: 'accent' },
};

const COLUMNS: DataTableColumn<Invoice>[] = [
  {
    key: 'number',
    header: 'Invoice',
    render: (i) => <span className="font-bold">{i.number}</span>,
  },
  { key: 'customerName', header: 'Customer' },
  { key: 'amount', header: 'Amount', numeric: true, render: (i) => formatINR(i.amount) },
  { key: 'dueDate', header: 'Due', render: (i) => formatDate(i.dueDate, 'day') },
  {
    key: 'status',
    header: 'Status',
    render: (i) => (
      <Chip dot variant={STATUS[i.status].variant}>
        {STATUS[i.status].label}
      </Chip>
    ),
  },
];

/** Latest invoices (17): the same invoice records as the order page and Customers timeline. */
export function InvoiceTable({ invoices, className }: { invoices: Invoice[]; className?: string }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={invoices}
      getRowId={(i) => i.number}
      caption="Latest invoices"
      rowSize="tight"
      minWidth="min-w-[520px]"
      className={className}
    />
  );
}
