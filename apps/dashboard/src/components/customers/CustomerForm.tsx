'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FormSection } from '@/components/form/FormSection';
import { focusFirstError } from '@/components/form/focusFirstError';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { BOOKING_SERVICES, BOOKING_SERVICE_LABELS, SERVICE_CREW } from '@/lib/data/bookingRules';
import {
  formatMobile,
  isEmail,
  isGstin,
  mobileDigits,
  nextCustomerId,
} from '@/lib/data/customerRules';
import {
  INDUSTRIES,
  INDUSTRY_LABELS,
  answerErrors,
  fromDraft,
  type AnswerDraft,
} from '@/lib/data/industryRules';
import type { PageMeta } from '@/config/pages';
import type { ServiceId } from '@/types/booking';
import type { CustomerKind, NewCustomer } from '@/types/customer';
import type { Industry } from '@/types/customerApp';
import { KIND_LABELS } from './labels';
import { BusinessFields } from './profile/BusinessFields';

type FieldName =
  'name' | 'industry' | 'area' | 'gstin' | 'contactName' | 'phone' | 'email' | 'siteLabel';
type Errors = Partial<Record<FieldName, string>>;

const KINDS: CustomerKind[] = ['contract', 'retail'];

/**
 * Add customer: the company and its industry, its contact person, billing address, first service
 * site, and the questions the customer app asks that industry at sign-up. Saved for the session
 * only (SessionProvider): the customer joins the Customers list and counts and the Overview
 * figures, can be picked on New booking and Create order, and opens on its own page.
 */
export function CustomerForm({
  meta,
  areas,
  ids,
}: {
  meta: PageMeta;
  /** Localities to choose from. */
  areas: string[];
  /** Stored customer ids, so the new one continues the sequence. */
  ids: string[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { baseline, changes, addCustomer } = useSession();
  const formId = useId();

  const [name, setName] = useState('');
  const [kind, setKind] = useState<CustomerKind>('contract');
  const [industry, setIndustry] = useState<Industry | ''>('');
  // Answers stay when the industry changes: questions both ask keep theirs.
  const [draft, setDraft] = useState<AnswerDraft>({});
  const [gstin, setGstin] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [siteLabel, setSiteLabel] = useState('Main building');
  const [siteAddress, setSiteAddress] = useState('');
  const [service, setService] = useState<ServiceId>('daily-housekeeping');
  // Errors show once a save was tried, then follow every edit.
  const [submitted, setSubmitted] = useState(false);

  function validate(): Errors {
    const next: Errors = {};
    if (!name.trim()) next.name = 'Enter the company name.';
    if (!industry) next.industry = 'Choose the industry.';
    if (!area) next.area = 'Choose the locality.';
    if (gstin.trim() && !isGstin(gstin))
      next.gstin = 'Enter the 15 character GSTIN, e.g. 36AABCU9603R1ZM, or leave it empty.';
    if (!contactName.trim()) next.contactName = 'Enter the contact person’s name.';
    if (!phone.trim()) next.phone = 'Enter a mobile number.';
    else if (!mobileDigits(phone)) next.phone = 'Enter a 10 digit mobile number starting 6 to 9.';
    if (!email.trim()) next.email = 'Enter an email address.';
    else if (!isEmail(email)) next.email = 'Enter an email address like name@company.in.';
    if (!siteLabel.trim()) next.siteLabel = 'Name the site, e.g. Main building.';
    return next;
  }

  const errors: Errors = submitted ? validate() : {};
  const wrongAnswers = industry ? answerErrors(industry, draft) : {};

  function save() {
    setSubmitted(true);
    if (!industry || Object.keys({ ...validate(), ...wrongAnswers }).length > 0) {
      toast({
        title: 'Check the customer',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      focusFirstError(formId);
      return;
    }
    const id = nextCustomerId([...ids, ...changes.customers.map((c) => c.id)]);
    const billing = address.trim() || `${area}, Hyderabad`;
    const label = siteLabel.trim();
    const customer: NewCustomer = {
      id,
      name: name.trim(),
      area,
      joinedOn: baseline.today,
      kind,
      gstin: gstin.trim().toUpperCase(),
      contactName: contactName.trim(),
      email: email.trim(),
      phone: formatMobile(mobileDigits(phone) ?? ''),
      address: billing,
      site: {
        id: `site-${id.replace('cus-', '')}-1`,
        customerId: id,
        label,
        address: siteAddress.trim() || `${label}, ${billing}`,
        service,
        staff: SERVICE_CREW[service],
        status: 'active',
      },
      profile: {
        industry,
        contactName: contactName.trim(),
        contactRole: contactRole.trim(),
        gstin: gstin.trim().toUpperCase(),
        answers: fromDraft(industry, draft),
      },
    };
    addCustomer(customer);
    toast({
      title: `${customer.name} added`,
      description: 'Saved for this session. Ready for bookings and orders.',
    });
    router.push(`/customers/${id}`);
  }

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          phoneActions="bar"
          actions={
            <>
              <Button variant="secondary" href="/customers">
                Cancel
              </Button>
              <Button type="submit" form={formId}>
                Save customer
              </Button>
            </>
          }
        />
      }
    >
      <form
        id={formId}
        noValidate
        aria-label="Add customer"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="@container mt-[3px]"
      >
        <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-2 phone:gap-3.5">
          <div className="grid gap-[23px] phone:gap-3.5">
            <FormSection title="Company">
              <div className="grid gap-3">
                <Field spacing="none" label="Company name" error={errors.name}>
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      autoComplete="organization"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  )}
                </Field>
                <Field spacing="none" label="Industry" error={errors.industry}>
                  {(p) => (
                    <Select
                      {...p}
                      tone="card"
                      value={industry}
                      placeholder="Choose the industry"
                      onChange={(e) => setIndustry(e.target.value as Industry)}
                      options={INDUSTRIES.map((i) => ({ value: i, label: INDUSTRY_LABELS[i] }))}
                    />
                  )}
                </Field>
                <div className="grid gap-3 @min-[560px]:grid-cols-2">
                  <Field spacing="none" label="Type">
                    {(p) => (
                      <Select
                        {...p}
                        tone="card"
                        value={kind}
                        onChange={(e) => setKind(e.target.value as CustomerKind)}
                        options={KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] }))}
                      />
                    )}
                  </Field>
                  <Field
                    spacing="none"
                    label="GSTIN (optional)"
                    hint="15 characters"
                    error={errors.gstin}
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
                </div>
              </div>
            </FormSection>

            <FormSection title="Contact person">
              <div className="grid gap-3">
                <div className="grid gap-3 @min-[560px]:grid-cols-2">
                  <Field spacing="none" label="Name" error={errors.contactName}>
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        autoComplete="name"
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
                        autoComplete="organization-title"
                        value={contactRole}
                        onChange={(e) => setContactRole(e.target.value)}
                      />
                    )}
                  </Field>
                </div>
                <div className="grid gap-3 @min-[560px]:grid-cols-2">
                  <Field spacing="none" label="Mobile" error={errors.phone}>
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        prefix="+91"
                        placeholder="98480 12345"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    )}
                  </Field>
                  <Field spacing="none" label="Email" error={errors.email}>
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        type="email"
                        autoComplete="email"
                        placeholder="name@company.in"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    )}
                  </Field>
                </div>
              </div>
            </FormSection>
          </div>

          <div className="grid gap-[23px] phone:gap-3.5">
            <FormSection title="Billing address">
              <div className="grid gap-3">
                <Field spacing="none" label="Address" hint="Building, street and pin code">
                  {(p) => (
                    <Textarea
                      {...p}
                      tone="card"
                      rows={2}
                      autoComplete="street-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  )}
                </Field>
                <Field spacing="none" label="Locality" error={errors.area}>
                  {(p) => (
                    <Select
                      {...p}
                      tone="card"
                      value={area}
                      placeholder="Choose a locality"
                      onChange={(e) => setArea(e.target.value)}
                      options={areas.map((a) => ({ value: a, label: a }))}
                    />
                  )}
                </Field>
              </div>
            </FormSection>

            <FormSection
              title="First service site"
              description="Where the crew goes. More sites can be added later."
            >
              <div className="grid gap-3">
                <div className="grid gap-3 @min-[560px]:grid-cols-2">
                  <Field spacing="none" label="Site name" error={errors.siteLabel}>
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        autoComplete="off"
                        value={siteLabel}
                        onChange={(e) => setSiteLabel(e.target.value)}
                      />
                    )}
                  </Field>
                  <Field spacing="none" label="Service">
                    {(p) => (
                      <Select
                        {...p}
                        tone="card"
                        value={service}
                        onChange={(e) => setService(e.target.value as ServiceId)}
                        options={BOOKING_SERVICES.map((s) => ({
                          value: s,
                          label: BOOKING_SERVICE_LABELS[s],
                        }))}
                      />
                    )}
                  </Field>
                </div>
                <Field
                  spacing="none"
                  label="Site address (optional)"
                  hint="Leave empty if it is the billing address."
                >
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      autoComplete="off"
                      value={siteAddress}
                      onChange={(e) => setSiteAddress(e.target.value)}
                    />
                  )}
                </Field>
              </div>
            </FormSection>
          </div>
        </div>
        <FormSection
          title="Business details"
          description={
            industry
              ? 'What the customer app asks them at sign-up. Leave out what you do not know.'
              : undefined
          }
          className="mt-[23px] phone:mt-3.5"
        >
          {industry ? (
            <BusinessFields
              industry={industry}
              draft={draft}
              errors={submitted ? wrongAnswers : {}}
              onChange={(key, value) => setDraft((d) => ({ ...d, [key]: value }))}
            />
          ) : (
            <p className="text-[13px] text-muted">
              Choose the industry first: each one has its own questions.
            </p>
          )}
        </FormSection>
      </form>
    </PageFrame>
  );
}
