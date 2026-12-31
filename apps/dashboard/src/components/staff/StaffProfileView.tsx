'use client';

import { useState, type ReactNode } from 'react';
import { EnvelopeSimple, Images, MapPin, Phone } from '@phosphor-icons/react/ssr';
import { ContactLines, DETAIL_COLUMN, DETAIL_GRID, Facts } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useSession } from '@/components/session/SessionProvider';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { ModalPresence } from '@/components/ui/Presence';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import { cn } from '@/lib/cn';
import { withStaffChanges } from '@/lib/data/staffRules';
import { formatDate, formatNumber, formatTime } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';
import type { StaffProfile, StaffShift } from '@/types/staff';
import { InvitationCard } from './InvitationCard';
import { WeekStrip } from './WeekStrip';
import { PhotoDialog, PhotoPair, hasPhotos, type PhotoShift } from './WorkPhotos';
import { DOCUMENT_LABELS, SHIFT_CHIP, STATUS_CHIP } from './labels';

/** Pairs of pictures shown on the page; every shift's own are one click away in the table. */
const GALLERY = 4;

/**
 * One person: general details, the shifts they worked with the section, the site and who gave
 * them the shift, and the pictures taken before and after. Clento's staff also show their
 * attendance; a customer's worker shows how far their invitation is. People added in this
 * session are found here too, with nothing recorded yet.
 */
export function StaffProfileView({
  id,
  profile: stored,
  notFound,
}: {
  id: string;
  profile: StaffProfile | null;
  notFound: ReactNode;
}) {
  const { changes } = useSession();
  const [open, setOpen] = useState<PhotoShift | null>(null);
  const added = changes.staff.find((s) => s.id === id);
  const profile: StaffProfile | null =
    stored ?? (added ? { person: added, facts: null, shifts: [], customerStaff: null } : null);
  if (!profile) return notFound;

  const { person: p, facts, shifts } = profile;
  const theirs = profile.customerStaff
    ? withStaffChanges([profile.customerStaff], changes.customerStaff)[0]
    : null;
  const done = shifts.filter((s) => s.state === 'done');
  const photos = shifts.filter(hasPhotos);
  const sections = [...new Set(done.map((s) => s.section))]
    .map((section) => ({ section, count: done.filter((s) => s.section === section).length }))
    .sort((a, b) => b.count - a.count);

  const meta = getPageMeta('/staff/[id]', {
    name: p.name,
    role: p.role,
    place: theirs ? `Works for ${theirs.customerName}` : p.siteName,
  });

  const columns: DataTableColumn<StaffShift>[] = [
    {
      key: 'date',
      header: 'Shift',
      width: '24%',
      render: (s) => (
        <span className="block whitespace-nowrap">
          <span className="block font-semibold">
            {formatDate(s.date, 'day')}, {s.name.toLowerCase()}
          </span>
          <span className="block text-[11px] font-normal text-muted">
            {formatTime(s.start)} to {formatTime(s.end)}
          </span>
        </span>
      ),
    },
    { key: 'section', phone: 'plain', header: 'Section', width: '16%', render: (s) => s.section },
    {
      key: 'place',
      phone: 'plain',
      header: 'Where',
      render: (s) => (
        <span className="block">
          {s.place}
          <span className="block text-[11px] text-muted">
            {s.byCustomer ? 'Given in the customer app' : 'Given by Clento'}
          </span>
        </span>
      ),
    },
    {
      key: 'state',
      phone: 'aside',
      header: 'Status',
      width: '15%',
      render: (s) => (
        <Chip dot variant={SHIFT_CHIP[s.state].variant}>
          {SHIFT_CHIP[s.state].label}
        </Chip>
      ),
    },
    {
      key: 'photos',
      phone: 'end',
      header: 'Photos',
      width: '14%',
      render: (s) =>
        hasPhotos(s) ? (
          <Button
            size="sm"
            variant="ghost"
            icon={Images}
            className="-ml-3.5 phone:ml-0"
            onClick={() => setOpen(s)}
          >
            View
            <span className="sr-only">
              {' '}
              photos of {formatDate(s.date, 'day')}, {s.section}
            </span>
          </Button>
        ) : (
          <span className="text-muted">
            None<span className="hidden phone:inline"> taken</span>
          </span>
        ),
    },
  ];

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <Button
              variant="secondary"
              icon={Phone}
              href={`tel:${p.phone.replace(/\s/g, '')}`}
              aria-label={`Call ${p.name}`}
            >
              Call
            </Button>
          }
        />
      }
    >
      <section
        aria-label="Figures"
        className="mt-[3px] grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
      >
        {theirs ? (
          <StatCard
            shape="kpi"
            label="With this customer since"
            value={formatDate(theirs.addedOn, 'monthYear')}
            footnote={theirs.siteName}
          />
        ) : (
          <StatCard
            shape="kpi"
            label="Attendance"
            value={p.attendance === null ? 'Not yet' : `${p.attendance}%`}
            footnote="Last 30 days"
          />
        )}
        <StatCard
          shape="kpi"
          label="Rating"
          value={p.rating?.toFixed(1) ?? 'Not yet'}
          footnote="From customers, out of 5"
        />
        <StatCard
          shape="kpi"
          label="Shifts done"
          value={formatNumber(done.length)}
          footnote="Last two weeks"
        />
        <StatCard
          shape="kpi"
          label="Experience"
          value={
            facts ? `${facts.experience} ${facts.experience === 1 ? 'year' : 'years'}` : 'Not given'
          }
          footnote={`Joined ${p.joined}`}
        />
      </section>

      <div className="@container mt-3">
        <div className={DETAIL_GRID}>
          <div className={DETAIL_COLUMN}>
            <FormSection
              title="Shifts"
              description="Sample shifts. Customers will give them in the customer app."
            >
              {sections.length > 0 && (
                <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Sections worked in">
                  {sections.map(({ section, count }) => (
                    <li
                      key={section}
                      className="flex h-7 items-center gap-1.5 rounded-full bg-mist px-3 text-xs font-semibold"
                    >
                      {section}
                      <span className="font-normal text-muted">
                        {formatNumber(count)}
                        <span className="sr-only"> shifts</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <DataTable
                columns={columns}
                rows={shifts}
                rowSize="airy"
                getRowId={(s) => s.id}
                caption={`Shifts of ${p.name}, newest first`}
                empty="No shifts yet."
              />
            </FormSection>

            {photos.length > 0 && (
              <FormSection
                title="Before and after"
                description="Sample pictures. Staff will take them in the staff app."
              >
                <ul className="grid gap-x-6 gap-y-5 @min-[560px]:grid-cols-2">
                  {photos.slice(0, GALLERY).map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setOpen(s)}
                        className={cn('block w-full rounded-[18px] text-left', FOCUS_RING)}
                      >
                        <PhotoPair shift={s} />
                        <span className="mt-1.5 block text-[13px] font-semibold">
                          {s.section}, {s.place}
                        </span>
                        <span className="block text-[11px] text-muted">
                          {formatDate(s.date)}
                          <span className="sr-only">, see larger</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </FormSection>
            )}
          </div>

          <div className={DETAIL_COLUMN}>
            {theirs && <InvitationCard person={theirs} />}
            <FormSection
              title="Details"
              action={
                <Chip dot variant={STATUS_CHIP[p.status].variant}>
                  {STATUS_CHIP[p.status].label}
                </Chip>
              }
            >
              <div className="mb-4 flex items-center gap-3">
                <Avatar name={p.name} size={52} tone="ink" aria-hidden />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold">{p.name}</p>
                  <p className="text-[11px] text-muted">
                    {p.role} · ID {p.code}
                  </p>
                </div>
              </div>
              <ContactLines
                items={[
                  {
                    icon: Phone,
                    label: 'Phone',
                    value: p.phone,
                    href: `tel:${p.phone.replace(/\s/g, '')}`,
                  },
                  {
                    icon: EnvelopeSimple,
                    label: 'Email',
                    value: facts?.email,
                    href: `mailto:${facts?.email ?? ''}`,
                  },
                  { icon: MapPin, label: 'Address', value: facts?.address },
                ]}
              />
              <Facts
                className="mt-3"
                items={[
                  { label: 'Born', value: facts && formatDate(facts.bornOn) },
                  { label: 'Blood group', value: facts?.bloodGroup },
                  { label: 'Languages', value: facts?.languages.join(', ') },
                  { label: 'Skills', value: p.skills.join(', ') },
                  {
                    label: 'Emergency contact',
                    value: facts && (
                      <>
                        {facts.emergency.name}, {facts.emergency.relation.toLowerCase()}
                        <span className="block text-xs font-normal text-muted">
                          {facts.emergency.phone}
                        </span>
                      </>
                    ),
                  },
                  {
                    label: 'Documents',
                    value: (
                      <span className="flex flex-wrap justify-end gap-1.5">
                        {(['id', 'police'] as const).map((doc) =>
                          p.documents.includes(doc) ? (
                            <Chip key={doc} dot variant="accent">
                              {DOCUMENT_LABELS[doc]}
                            </Chip>
                          ) : (
                            <Chip key={doc} variant="neutral">
                              {DOCUMENT_LABELS[doc]} pending
                            </Chip>
                          ),
                        )}
                      </span>
                    ),
                  },
                ]}
              />
            </FormSection>
            {!theirs && (
              <FormSection title="Attendance this week">
                <WeekStrip week={p.week} />
              </FormSection>
            )}
          </div>
        </div>
      </div>
      <ModalPresence open={open !== null}>
        {open && <PhotoDialog shift={open} onClose={() => setOpen(null)} />}
      </ModalPresence>
    </PageFrame>
  );
}
