'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChoiceGroup } from '@/components/form/ChoiceGroup';
import { FormPage } from '@/components/form/FormPage';
import { FormSection } from '@/components/form/FormSection';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useSession } from '@/components/session/SessionProvider';
import { Checkbox } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { formatMobile, mobileDigits } from '@/lib/data/customerRules';
import {
  NON_CLEANING_ROLES,
  DRIVER_ROLE,
  ROLE_SKILLS,
  STAFF_ROLES,
  STAFF_SKILLS,
  nextStaffIds,
  skillList,
} from '@/lib/data/staffRules';
import { daysBetween, isIsoDate, shiftDays, startOfWeek } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import type { PageMeta } from '@/config/pages';
import type { StaffDetail, StaffDocument } from '@/types/staff';
import { DOCUMENT_LABELS } from './labels';

type Errors = Partial<Record<'name' | 'role' | 'phone' | 'skills' | 'joined', string>>;

const DOCUMENTS: StaffDocument[] = ['id', 'police'];

/** What each kind of role can do once added, for the toast. */
const nextStep = (role: string) =>
  role === DRIVER_ROLE
    ? 'Can be given deliveries when an order is packed.'
    : NON_CLEANING_ROLES.includes(role)
      ? 'On the staff list.'
      : 'Can be put on bookings on Assign staff.';

/**
 * Add staff: who they are, what they can do, and which checks are done. Saved for the session
 * only (SessionProvider): the person joins the Staff list as Available, cleaning staff can be
 * picked on Assign staff, and drivers when an order is dispatched. Attendance and rating stay
 * empty until there is something to count.
 */
export function StaffForm({
  meta,
  staff,
}: {
  meta: PageMeta;
  /** Stored ids, so the new ones continue the sequence, and phones, so one is not added twice. */
  staff: Pick<StaffDetail, 'id' | 'code' | 'name' | 'phone'>[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { baseline, changes, addStaff } = useSession();
  const formId = useId();
  const everyone = [...staff, ...changes.staff];

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [documents, setDocuments] = useState<StaffDocument[]>([]);
  const [joinedOn, setJoinedOn] = useState(baseline.today);
  const [submitted, setSubmitted] = useState(false);

  function changeRole(next: string) {
    // A new role brings its usual skills, unless the ticked ones were changed by hand.
    const usual = ROLE_SKILLS[role] ?? [];
    const untouched = skills.length === usual.length && usual.every((s) => skills.includes(s));
    if (untouched) setSkills([...(ROLE_SKILLS[next] ?? [])]);
    setRole(next);
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!name.trim()) next.name = 'Enter their full name.';
    if (!role) next.role = 'Choose the role.';
    const digits = mobileDigits(phone);
    const same = digits && everyone.find((p) => p.phone === formatMobile(digits));
    if (!phone.trim()) next.phone = 'Enter a mobile number.';
    else if (!digits) next.phone = 'Enter a 10 digit mobile number starting 6 to 9.';
    else if (same) next.phone = `${same.name} already has this number.`;
    if (skills.length === 0) next.skills = 'Choose at least one skill.';
    if (!isIsoDate(joinedOn)) next.joined = 'Enter the joining date.';
    else if (joinedOn > baseline.today) next.joined = 'The joining date cannot be in the future.';
    return next;
  }

  const errors: Errors = submitted ? validate() : {};

  function save() {
    setSubmitted(true);
    if (Object.keys(validate()).length > 0) {
      toast({
        title: 'Check the details',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      focusFirstError(formId);
      return;
    }
    const { id, code } = nextStaffIds(everyone);
    const weekStart = startOfWeek(baseline.today);
    const fullName = name.trim().replace(/\s+/g, ' ');
    const person: StaffDetail = {
      id,
      code,
      name: fullName,
      shortName: fullName.split(' ')[0],
      role,
      status: 'available',
      siteId: null,
      siteName: 'Unassigned',
      attendance: null,
      rating: null,
      jobs30: 0,
      joined: formatDate(joinedOn, 'monthYear'),
      phone: formatMobile(mobileDigits(phone) ?? ''),
      skills: skillList(STAFF_SKILLS.filter((s) => skills.includes(s))),
      documents,
      week: Array.from({ length: daysBetween(weekStart, baseline.today) + 1 }, (_, i) =>
        shiftDays(weekStart, i) < joinedOn ? 'before' : 'present',
      ),
    };
    addStaff(person);
    toast({ title: `${person.name} added`, description: nextStep(role) });
    router.push(`/staff?s=${id}`);
  }

  return (
    <FormPage
      meta={meta}
      formId={formId}
      cancelHref="/staff"
      submitLabel="Add person"
      onSubmit={save}
    >
      <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-2 phone:gap-3.5">
        <FormSection title="Person">
          <div className="grid gap-3">
            <Field spacing="none" label="Full name" error={errors.name}>
              {(p) => (
                <Input
                  {...p}
                  tone="card"
                  autoComplete="off"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              )}
            </Field>
            <Field spacing="none" label="Role" error={errors.role}>
              {(p) => (
                <Select
                  {...p}
                  tone="card"
                  value={role}
                  placeholder="Choose a role"
                  onChange={(e) => changeRole(e.target.value)}
                  options={STAFF_ROLES.map((r) => ({ value: r, label: r }))}
                />
              )}
            </Field>
            <div className="grid gap-3 @min-[560px]:grid-cols-2">
              <Field spacing="none" label="Mobile" error={errors.phone}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    prefix="+91"
                    placeholder="98480 12345"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                )}
              </Field>
              <Field spacing="none" label="Joined on" error={errors.joined}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    type="date"
                    max={baseline.today}
                    value={joinedOn}
                    onChange={(e) => setJoinedOn(e.target.value)}
                  />
                )}
              </Field>
            </div>
          </div>
        </FormSection>

        <FormSection title="Skills and checks">
          <div className="grid gap-[18px]">
            <ChoiceGroup
              label="Skills"
              hint="Choosing a role ticks its usual skills."
              error={errors.skills}
            >
              {(p) => (
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 pt-1">
                  {STAFF_SKILLS.map((s) => (
                    <Checkbox
                      key={s}
                      {...p}
                      label={s}
                      checked={skills.includes(s)}
                      onChange={(e) =>
                        setSkills((all) =>
                          e.target.checked ? [...all, s] : all.filter((x) => x !== s),
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </ChoiceGroup>
            <ChoiceGroup
              label="Documents already checked"
              hint="Anything left unticked shows as pending."
            >
              {() => (
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 pt-1">
                  {DOCUMENTS.map((d) => (
                    <Checkbox
                      key={d}
                      label={DOCUMENT_LABELS[d]}
                      checked={documents.includes(d)}
                      onChange={(e) =>
                        setDocuments((all) =>
                          e.target.checked ? [...all, d] : all.filter((x) => x !== d),
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </ChoiceGroup>
          </div>
        </FormSection>
      </div>
    </FormPage>
  );
}
