'use client';

import { Plus } from '@phosphor-icons/react/ssr';
import { PageLink, useCanOpen } from '@/components/session/PageLink';
import { FormSection } from '@/components/form/FormSection';
import { Button } from '@/components/ui/Button';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import {
  CATEGORY_LABELS,
  COMPLAINT_STATUS_LABELS,
  PRIORITY_LABELS,
} from '@/lib/data/complaintRules';
import { formatNumber } from '@/lib/format';
import type { ComplaintStatus } from '@/types/complaint';
import type { LiveCustomer } from './useCustomerPage';

const STATUS: Record<ComplaintStatus, ChipVariant> = {
  open: 'danger',
  'in-progress': 'accent',
  resolved: 'success',
};

/** Every complaint and request from this customer, newest first. */
export function ComplaintsTab({ live }: { live: LiveCustomer }) {
  const { tickets, customer } = live;
  const canOpen = useCanOpen();
  return (
    <FormSection
      title="Complaints and issues"
      action={
        canOpen('/complaints/new') && (
          <Button size="sm" variant="secondary" href={`/complaints/new?customer=${customer.id}`}>
            <Plus size={14} weight="bold" aria-hidden />
            New ticket
          </Button>
        )
      }
    >
      {tickets.length === 0 ? (
        <p className="text-[13px] text-muted">Nothing reported by {customer.name}.</p>
      ) : (
        <ul className="-mt-2">
          {tickets.map((t) => {
            const last = t.messages.at(-1);
            return (
              <li
                key={t.id}
                className="flex items-start justify-between gap-4 border-b border-line-soft py-3 last:border-b-0"
              >
                <div className="min-w-0">
                  <PageLink href={`/complaints?c=${t.id}`} className="text-[13px]">
                    {t.title}
                  </PageLink>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {t.ref} · {CATEGORY_LABELS[t.category]} · {PRIORITY_LABELS[t.priority]} ·{' '}
                    {t.createdWhen} · from {t.contact}
                  </p>
                  {last && (
                    <p className="mt-1 line-clamp-2 text-xs leading-[18px]">
                      <span className="sr-only">Last message: </span>
                      {last.text}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-muted">
                    {t.assignee ? `With ${t.assignee}` : 'Nobody has it yet'}
                    {t.messages.length > 1 && ` · ${formatNumber(t.messages.length)} messages`}
                  </p>
                </div>
                <Chip dot variant={STATUS[t.status]}>
                  {COMPLAINT_STATUS_LABELS[t.status]}
                </Chip>
              </li>
            );
          })}
        </ul>
      )}
    </FormSection>
  );
}
