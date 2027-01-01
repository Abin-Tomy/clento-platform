'use client';

import { useState } from 'react';
import { CaretRight } from '@phosphor-icons/react/ssr';
import { Facts, TextLink } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Modal } from '@/components/ui/Modal';
import { ModalPresence } from '@/components/ui/Presence';
import { cn } from '@/lib/cn';
import { daysBetween } from '@/lib/dates';
import { paymentTerms, vendorContractStatus } from '@/lib/data/purchaseRules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';
import type { Vendor, VendorContract } from '@/types/vendor';
import { VENDOR_CONTRACT_CHIP } from './labels';

const days = (n: number) => `${formatNumber(n)} ${n === 1 ? 'day' : 'days'}`;

function StatusChip({ contract, today }: { contract: VendorContract; today: string }) {
  const chip = VENDOR_CONTRACT_CHIP[vendorContractStatus(contract, today)];
  return (
    <Chip dot variant={chip.variant}>
      {chip.label}
    </Chip>
  );
}

/** The contracts with one vendor, newest first. Each opens with its terms and products. */
export function VendorContracts({
  vendor,
  contracts,
  nameOf,
  today,
}: {
  vendor: Vendor;
  contracts: VendorContract[];
  nameOf: (productId: string) => string;
  today: string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = contracts.find((c) => c.id === openId);
  return (
    <FormSection title="Contracts">
      {contracts.length === 0 ? (
        <p className="text-[13px] text-muted">No contract with {vendor.name} yet.</p>
      ) : (
        <ul className="-mt-2">
          {contracts.map((c) => (
            <li key={c.id} className="border-b border-line-soft last:border-b-0">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setOpenId(c.id)}
                className={cn(
                  'flex min-h-[56px] w-full items-center gap-3 rounded-[14px] py-2 text-left hover:bg-mist/70',
                  FOCUS_RING,
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] leading-[17px] font-semibold">{c.title}</span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    {c.id} · {formatDate(c.start)} to {formatDate(c.end)}
                  </span>
                </span>
                <StatusChip contract={c} today={today} />
                <CaretRight size={14} weight="bold" aria-hidden className="shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ModalPresence open={open !== undefined}>
        {open && (
          <Modal
            open
            onClose={() => setOpenId(null)}
            maxWidth={560}
            title={open.title}
            description={`${open.id} with ${vendor.name}`}
            footer={
              <Button variant="secondary" onClick={() => setOpenId(null)}>
                Close
              </Button>
            }
          >
            <Details contract={open} nameOf={nameOf} today={today} />
          </Modal>
        )}
      </ModalPresence>
    </FormSection>
  );
}

function Details({
  contract: c,
  nameOf,
  today,
}: {
  contract: VendorContract;
  nameOf: (productId: string) => string;
  today: string;
}) {
  const ended = vendorContractStatus(c, today) === 'ended';
  return (
    <>
      <Facts
        className="-mt-2"
        items={[
          { label: 'Status', value: <StatusChip contract={c} today={today} /> },
          { label: 'Starts', value: formatDate(c.start) },
          {
            label: ended ? 'Ended' : 'Ends',
            value: ended
              ? formatDate(c.end)
              : `${formatDate(c.end)}, in ${days(daysBetween(today, c.end))}`,
          },
          { label: 'Payment', value: paymentTerms(c.paymentDays) },
          { label: 'Delivery time', value: `Within ${days(c.leadDays)}` },
          { label: 'Minimum order', value: formatINR(c.minimumOrder) },
          { label: 'Discount', value: `${c.discountPercent}% off their price list` },
          { label: 'Notice to end it', value: days(c.noticeDays) },
          { label: 'Signed for Clento', value: c.signedBy },
          { label: 'Signed for the vendor', value: c.vendorSignedBy },
        ]}
      />
      <h3 className="mt-5 text-[13px] font-semibold">Products covered</h3>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-[13px]">
        {c.productIds.map((id) => (
          <li key={id}>
            <TextLink href={`/products/${id}`}>{nameOf(id)}</TextLink>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 text-[13px] font-semibold">Also agreed</h3>
      <ul className="mt-2 list-disc space-y-1 pl-4 text-[13px] leading-[19px] marker:text-muted">
        {c.terms.map((term) => (
          <li key={term}>{term}</li>
        ))}
      </ul>
    </>
  );
}
