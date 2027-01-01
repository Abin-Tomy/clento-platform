'use client';

import { useId, useState } from 'react';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { isGstin } from '@/lib/data/customerRules';
import {
  INDUSTRIES,
  INDUSTRY_LABELS,
  answerErrors,
  fromDraft,
  toDraft,
} from '@/lib/data/industryRules';
import type { BusinessProfile, Industry } from '@/types/customerApp';
import { BusinessFields } from './BusinessFields';

/** Corrects what a customer said at sign-up. The property and the suggestions follow it. */
export function EditDetailsDialog({
  id,
  name,
  profile,
  onClose,
}: {
  id: string;
  name: string;
  profile: BusinessProfile;
  onClose: () => void;
}) {
  const formId = useId();
  const { toast } = useToast();
  const { changeCustomerApp } = useSession();
  const [industry, setIndustry] = useState<Industry>(profile.industry);
  const [contactName, setContactName] = useState(profile.contactName);
  const [contactRole, setContactRole] = useState(profile.contactRole);
  const [gstin, setGstin] = useState(profile.gstin);
  // Answers of another industry stay in the draft, so switching back loses nothing.
  const [draft, setDraft] = useState(() => toDraft(profile.answers));
  const [submitted, setSubmitted] = useState(false);

  const answers = answerErrors(industry, draft);
  const errors = {
    contactName: contactName.trim() ? undefined : 'Enter the contact person’s name.',
    gstin:
      gstin.trim() && !isGstin(gstin)
        ? 'Enter the 15 character GSTIN, or leave it empty.'
        : undefined,
  };

  function save() {
    setSubmitted(true);
    if (Object.keys(answers).length > 0 || errors.contactName || errors.gstin) {
      focusFirstError(formId);
      return;
    }
    changeCustomerApp(id, {
      profile: {
        industry,
        contactName: contactName.trim(),
        contactRole: contactRole.trim(),
        gstin: gstin.trim().toUpperCase(),
        answers: fromDraft(industry, draft),
      },
    });
    toast({ title: 'Details saved', description: 'The property and suggestions follow them.' });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={820}
      title="Edit business details"
      description={`What ${name} told Clento when they signed up.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Save details
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="@container grid gap-6"
      >
        <div className="grid items-start gap-3 @min-[480px]:grid-cols-2">
          <Field spacing="none" label="Industry">
            {(p) => (
              <Select
                {...p}
                tone="card"
                value={industry}
                onChange={(e) => setIndustry(e.target.value as Industry)}
                options={INDUSTRIES.map((i) => ({ value: i, label: INDUSTRY_LABELS[i] }))}
              />
            )}
          </Field>
          <Field
            spacing="none"
            label="GSTIN (optional)"
            error={submitted ? errors.gstin : undefined}
          >
            {(p) => (
              <Input
                {...p}
                tone="card"
                autoComplete="off"
                spellCheck={false}
                maxLength={15}
                className="uppercase"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
              />
            )}
          </Field>
          <Field
            spacing="none"
            label="Contact person"
            error={submitted ? errors.contactName : undefined}
          >
            {(p) => (
              <Input
                {...p}
                tone="card"
                autoComplete="off"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            )}
          </Field>
          <Field spacing="none" label="Their job (optional)">
            {(p) => (
              <Input
                {...p}
                tone="card"
                autoComplete="off"
                value={contactRole}
                onChange={(e) => setContactRole(e.target.value)}
              />
            )}
          </Field>
        </div>
        <BusinessFields
          industry={industry}
          draft={draft}
          errors={submitted ? answers : {}}
          onChange={(key, value) => setDraft((d) => ({ ...d, [key]: value }))}
        />
      </form>
    </Modal>
  );
}
