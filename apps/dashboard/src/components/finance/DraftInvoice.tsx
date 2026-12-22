'use client';

import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { invoiceTotals, lineAmounts } from '@/lib/data/invoiceRules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import type { Invoice } from '@/types/finance';

/** One draft invoice: its lines and totals, and Delete with an undo. */
export function DraftInvoice({ draft, onClose }: { draft: Invoice | null; onClose: () => void }) {
  const { addInvoice, removeInvoice } = useSession();
  const { toast } = useToast();
  const lines = draft?.lines ?? [];
  const totals = invoiceTotals(lines);

  function remove() {
    if (!draft) return;
    removeInvoice(draft.number);
    onClose();
    toast({
      title: `${draft.number} deleted`,
      description: `The invoice for ${draft.customerName}.`,
      actionLabel: 'Undo',
      onAction: () => addInvoice(draft),
    });
  }

  return (
    <Modal
      open={draft !== null}
      onClose={onClose}
      maxWidth={600}
      title={draft?.number ?? ''}
      description={
        draft
          ? `${draft.customerName} · dated ${formatDate(draft.issuedDate)}, due ${formatDate(draft.dueDate)}`
          : undefined
      }
      footer={
        <>
          <Button variant="ghost" onClick={remove}>
            Delete draft
          </Button>
          <Button onClick={onClose}>Done</Button>
        </>
      }
    >
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">Invoice lines</caption>
        <thead>
          <tr className="h-[34px] border-b border-line text-left text-[11px] text-muted">
            <th scope="col" className="font-semibold">
              Description
            </th>
            <th scope="col" className="pl-3 text-right font-semibold">
              Qty
            </th>
            <th scope="col" className="pl-3 text-right font-semibold">
              Rate
            </th>
            <th scope="col" className="pl-3 text-right font-semibold">
              GST
            </th>
            <th scope="col" className="pl-3 text-right font-semibold">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, i) => (
            <tr key={i} className="border-b border-line-soft tabular-nums">
              <td className="py-3 [overflow-wrap:anywhere]">{line.description}</td>
              <td className="pl-3 text-right">{formatNumber(line.quantity)}</td>
              <td className="pl-3 text-right">{formatINR(line.rate)}</td>
              <td className="pl-3 text-right">{line.gstRate}%</td>
              <td className="pl-3 text-right font-semibold">
                {formatINR(lineAmounts(line).total)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-3 ml-auto grid w-fit grid-cols-[1fr_auto] gap-x-8 gap-y-1.5 tabular-nums">
        <dt className="text-muted">Before GST</dt>
        <dd className="text-right">{formatINR(totals.net)}</dd>
        <dt className="text-muted">GST</dt>
        <dd className="text-right">{formatINR(totals.gst)}</dd>
        <dt className="font-semibold">Total</dt>
        <dd className="text-right font-semibold">{formatINR(totals.total)}</dd>
      </dl>
      {draft?.notes && (
        <p className="mt-4 whitespace-pre-wrap">
          <span className="font-semibold">Notes: </span>
          {draft.notes}
        </p>
      )}
      <p className="mt-4 text-[11px] text-muted">
        A draft has no invoice number yet. It gets one when it is issued, which is not available
        yet.
      </p>
    </Modal>
  );
}
