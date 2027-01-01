'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FormSection } from '@/components/form/FormSection';
import { ListSelect } from '@/components/list/ListSelect';
import { Pagination } from '@/components/list/Pagination';
import { SectionCounts, ShiftTable } from '@/components/staff/ShiftTable';
import {
  PhotoDialog,
  PhotoGallery,
  hasPhotos,
  type PhotoShift,
} from '@/components/staff/WorkPhotos';
import { ModalPresence } from '@/components/ui/Presence';
import { formatDate } from '@/lib/format';
import { pageSlice, paginate, parsePage } from '@/lib/list';
import type { LiveCustomer } from './useCustomerPage';

const PAGE_SIZE = 10;
const GALLERY = 6;
const EVERYONE = 'all';

/**
 * Shifts at this customer over the last two weeks, by everyone who worked there, and the pictures
 * taken before and after. ?who= keeps one person's, ?page= pages the table.
 */
export function TeamShifts({ live }: { live: LiveCustomer }) {
  const params = useSearchParams();
  const [open, setOpen] = useState<PhotoShift | null>(null);
  const { shifts, customer } = live;
  const people = [...new Map(shifts.map((s) => [s.personId, s.personName]))].sort((a, b) =>
    a[1].localeCompare(b[1]),
  );
  const who = people.find(([id]) => id === params.get('who'))?.[0] ?? EVERYONE;
  const own = who === EVERYONE ? shifts : shifts.filter((s) => s.personId === who);
  const info = paginate(own.length, parsePage(params.get('page') ?? undefined), PAGE_SIZE);
  // One of each section first, so the pictures show the range of the work.
  const pictured = own.filter(hasPhotos);
  const firsts = pictured.filter(
    (s, i) => pictured.findIndex((x) => x.section === s.section) === i,
  );
  const photos = [...firsts, ...pictured.filter((s) => !firsts.includes(s))].slice(0, GALLERY);

  return (
    <>
      <FormSection
        title="Shifts"
        description="Sample shifts of the last two weeks. Customers will give them in the customer app."
      >
        {shifts.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <SectionCounts shifts={own} />
            <ListSelect
              param="who"
              label="Whose shifts"
              surface="card"
              className="ml-auto"
              value={who}
              defaultValue={EVERYONE}
              options={[
                { value: EVERYONE, label: 'Everyone' },
                ...people.map(([id, name]) => ({ value: id, label: name })),
              ]}
            />
          </div>
        )}
        <ShiftTable
          shifts={pageSlice(own, info)}
          personOf={(s) => ({ name: s.personName, href: s.personHref })}
          caption={`Shifts at ${customer.name}, newest first`}
          empty={
            <p className="py-8 text-center text-[13px] text-muted">
              No shifts yet. They give them in the customer app.
            </p>
          }
          onPhotos={setOpen}
        />
        {own.length > PAGE_SIZE && (
          <Pagination
            className="mt-2.5"
            noun="shifts"
            pathname={`/customers/${customer.id}`}
            searchParams={Object.fromEntries(params.entries())}
            info={info}
          />
        )}
      </FormSection>
      {photos.length > 0 && (
        <FormSection
          title="Before and after"
          description="Sample photos. Staff will take them in the staff app."
        >
          <PhotoGallery
            items={photos.map((s) => ({
              id: s.id,
              scene: s.scene,
              title: `${s.section}, ${s.place}`,
              detail: `${formatDate(s.date)} · ${s.personName}`,
              onOpen: () => setOpen(s),
            }))}
          />
        </FormSection>
      )}
      <ModalPresence open={open !== null}>
        {open && <PhotoDialog shift={open} onClose={() => setOpen(null)} />}
      </ModalPresence>
    </>
  );
}
