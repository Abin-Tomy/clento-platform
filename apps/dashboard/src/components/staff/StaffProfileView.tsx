'use client';

import { useState, type ReactNode } from 'react';
import { EnvelopeSimple, MapPin, MapTrifold, Phone } from '@phosphor-icons/react/ssr';
import { ContactLines, DETAIL_COLUMN, DETAIL_GRID, Facts } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useSession } from '@/components/session/SessionProvider';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ModalPresence } from '@/components/ui/Presence';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import { withStaffChanges } from '@/lib/data/staffRules';
import { formatDate, formatNumber } from '@/lib/format';
import type { StaffProfile } from '@/types/staff';
import { InvitationCard } from './InvitationCard';
import { SectionCounts, ShiftTable } from './ShiftTable';
import { WeekStrip } from './WeekStrip';
import { PhotoDialog, PhotoGallery, hasPhotos, type PhotoShift } from './WorkPhotos';
import { DOCUMENT_LABELS, STATUS_CHIP } from './labels';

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
  onLiveMap,
  notFound,
}: {
  id: string;
  profile: StaffProfile | null;
  /** They are on duty and share their position. */
  onLiveMap: boolean;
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

  const meta = getPageMeta('/staff/[id]', {
    name: p.name,
    role: p.role,
    place: theirs ? `Works for ${theirs.customerName}` : p.siteName,
  });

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
            <>
              {onLiveMap && (
                <Button variant="secondary" icon={MapTrifold} href={`/live-map?p=${p.id}`}>
                  Live map
                </Button>
              )}
              <Button
                variant="secondary"
                icon={Phone}
                href={`tel:${p.phone.replace(/\s/g, '')}`}
                aria-label={`Call ${p.name}`}
              >
                Call
              </Button>
            </>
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
              <div className="mb-3 empty:hidden">
                <SectionCounts shifts={shifts} />
              </div>
              <ShiftTable
                shifts={shifts}
                caption={`Shifts of ${p.name}, newest first`}
                empty="No shifts yet."
                onPhotos={setOpen}
              />
            </FormSection>

            {photos.length > 0 && (
              <FormSection
                title="Before and after"
                description="Sample photos. Staff will take them in the staff app."
              >
                <PhotoGallery
                  items={photos.slice(0, GALLERY).map((s) => ({
                    id: s.id,
                    scene: s.scene,
                    title: `${s.section}, ${s.place}`,
                    detail: formatDate(s.date),
                    onOpen: () => setOpen(s),
                  }))}
                />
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
