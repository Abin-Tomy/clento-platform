'use client';

import { useId, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { focusFirstError } from '@/components/form/focusFirstError';
import { FormPage } from '@/components/form/FormPage';
import { FormSection } from '@/components/form/FormSection';
import { useSession } from '@/components/session/SessionProvider';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import type { PageMeta } from '@/config/pages';
import { mergeVendors, nextVendorId, paymentTerms, vendorErrors } from '@/lib/data/purchaseRules';
import type { Vendor, VendorDraft } from '@/types/vendor';

const PAYMENT_DAYS = [0, 7, 15, 30, 45, 60];

const EMPTY: VendorDraft = {
  name: '',
  area: '',
  contact: '',
  phone: '',
  email: '',
  address: '',
  gstin: '',
  supplies: '',
  paymentDays: '30',
  leadDays: '3',
  notes: '',
};

const draftOf = (v: Vendor): VendorDraft => ({
  ...v,
  paymentDays: String(v.paymentDays),
  leadDays: String(v.leadDays),
  notes: v.notes ?? '',
});

/** Add vendor, or change one with ?edit=<id>. Saved for the session (SessionProvider). */
export function VendorForm({ meta, vendors: stored }: { meta: PageMeta; vendors: Vendor[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const { baseline, changes, saveVendor } = useSession();
  const formId = useId();
  const vendors = mergeVendors(stored, changes.vendors);
  const editing = vendors.find((v) => v.id === params.get('edit'));

  const [draft, setDraft] = useState<VendorDraft>(() => (editing ? draftOf(editing) : EMPTY));
  const [submitted, setSubmitted] = useState(false);
  const others = vendors.filter((v) => v.id !== editing?.id).map((v) => v.name);
  const errors = submitted ? vendorErrors(draft, others) : {};
  const set = (key: keyof VendorDraft) => (e: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  function save() {
    setSubmitted(true);
    if (Object.keys(vendorErrors(draft, others)).length > 0) {
      toast({
        title: 'Check the vendor',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      return focusFirstError(formId);
    }
    const id = editing?.id ?? nextVendorId(vendors.map((v) => v.id));
    saveVendor({
      id,
      name: draft.name.trim(),
      area: draft.area.trim(),
      contact: draft.contact.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      address: draft.address.trim(),
      gstin: draft.gstin.trim().toUpperCase(),
      supplies: draft.supplies.trim(),
      paymentDays: Number(draft.paymentDays),
      leadDays: Number(draft.leadDays),
      since: editing?.since ?? baseline.today,
      notes: draft.notes.trim() || undefined,
    });
    toast({ title: editing ? `${draft.name.trim()} saved` : `${draft.name.trim()} added` });
    router.push(`/vendors/${id}`);
  }

  const text = (
    key: Exclude<keyof VendorDraft, 'paymentDays'>,
    label: string,
    props: {
      placeholder?: string;
      type?: string;
      inputMode?: 'numeric' | 'tel' | 'email';
      suffix?: string;
      hint?: string;
      disabled?: boolean;
    } = {},
  ) => {
    const { hint, ...input } = props;
    return (
      <Field spacing="none" label={label} error={errors[key]} hint={hint}>
        {(p) => (
          <Input
            {...p}
            {...input}
            tone="card"
            autoComplete="off"
            value={draft[key]}
            onChange={set(key)}
          />
        )}
      </Field>
    );
  };

  return (
    <FormPage
      meta={
        editing
          ? { ...meta, title: `Edit ${editing.name}`, subtitle: 'Changes last for this session' }
          : meta
      }
      formId={formId}
      cancelHref={editing ? `/vendors/${editing.id}` : '/vendors'}
      submitLabel={editing ? 'Save vendor' : 'Add vendor'}
      onSubmit={save}
    >
      <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-2 phone:gap-3.5">
        <FormSection title="Vendor">
          <div className="grid gap-3">
            {text('name', 'Name', {
              placeholder: 'Shine Chem Pvt Ltd',
              disabled: editing !== undefined,
              hint: editing ? 'Products are listed under this name, so it stays.' : undefined,
            })}
            {text('supplies', 'What they supply', { placeholder: 'Floor cleaners, sanitisers' })}
            <div className="grid grid-cols-2 gap-3 @max-[480px]:grid-cols-1">
              {text('area', 'Area', { placeholder: 'Balanagar' })}
              {text('gstin', 'GSTIN', { placeholder: '36AAAAA0000A1Z5' })}
            </div>
            {text('address', 'Address')}
          </div>
        </FormSection>
        <FormSection title="Contact and terms">
          <div className="grid gap-3">
            {text('contact', 'Contact person')}
            <div className="grid grid-cols-2 gap-3 @max-[480px]:grid-cols-1">
              {text('phone', 'Phone', { type: 'tel', inputMode: 'tel' })}
              {text('email', 'Email', { type: 'email', inputMode: 'email' })}
              <Field spacing="none" label="Payment terms">
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    value={draft.paymentDays}
                    onChange={set('paymentDays')}
                    options={PAYMENT_DAYS.map((d) => ({
                      value: String(d),
                      label: paymentTerms(d),
                    }))}
                  />
                )}
              </Field>
              {text('leadDays', 'Delivery time', { inputMode: 'numeric', suffix: 'days' })}
            </div>
            <Field spacing="none" label="Notes">
              {(p) => (
                <Textarea
                  {...p}
                  tone="card"
                  placeholder="Delivery hours, minimum quantities"
                  value={draft.notes}
                  onChange={set('notes')}
                />
              )}
            </Field>
          </div>
        </FormSection>
      </div>
    </FormPage>
  );
}
