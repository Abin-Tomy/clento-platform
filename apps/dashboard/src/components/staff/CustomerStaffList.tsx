'use client';

import { useState, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PaperPlaneTilt } from '@phosphor-icons/react/ssr';
import { TextLink } from '@/components/detail/parts';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { ModalPresence } from '@/components/ui/Presence';
import {
  CUSTOMER_STAFF_TABS,
  CUSTOMER_STAFF_TAB_LABELS,
  canInvite,
  customerStaffMatches,
  inCustomerStaffTab,
} from '@/lib/data/staffRules';
import { formatDate } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { CustomerStaff } from '@/types/staff';
import { InviteDialog } from './InviteDialog';
import { INVITATION_CHIP } from './labels';

const PATH = '/staff';
const PAGE_SIZE = 8;

/**
 * Workers the customers chose themselves. They enrol in the Clento staff app first; then Clento
 * invites them. URL state, next to ?group=customer: ?tab= (all), ?q= and ?page=.
 */
export function CustomerStaffList({
  people,
  noDataIllustration,
}: {
  people: CustomerStaff[];
  noDataIllustration: ReactNode;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const searchParams = Object.fromEntries(params.entries());
  const tab = parseEnum(params.get('tab') ?? undefined, CUSTOMER_STAFF_TABS) ?? 'all';
  const q = parseQuery(params.get('q') ?? undefined);
  const [inviting, setInviting] = useState<CustomerStaff | null>(null);

  const matching = people.filter((p) => customerStaffMatches(p, q));
  const shown = matching.filter((p) => inCustomerStaffTab(p, tab));
  const info = paginate(shown.length, parsePage(params.get('page') ?? undefined), PAGE_SIZE);

  const columns: DataTableColumn<CustomerStaff>[] = [
    {
      key: 'name',
      header: 'Staff',
      render: (p) => (
        <span className="flex items-center gap-2.5">
          <Avatar name={p.name} size={32} tone="ink" aria-hidden />
          <span className="min-w-0">
            <TextLink href={`${PATH}/${p.id}`} quiet className="whitespace-nowrap">
              {p.name}
            </TextLink>
            <span className="block text-[11px] text-muted">{p.role}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'customer',
      phone: 'plain',
      header: 'Added by',
      width: '22%',
      render: (p) => (
        <span className="block">
          {p.customerName}
          <span className="block text-[11px] whitespace-nowrap text-muted phone:ml-1.5 phone:inline">
            {formatDate(p.addedOn)}
          </span>
        </span>
      ),
    },
    {
      key: 'phone',
      phone: 'field',
      hideBelow: 840,
      header: 'Phone',
      width: '15%',
      render: (p) => <span className="whitespace-nowrap tabular-nums">{p.phone}</span>,
    },
    {
      key: 'enrolled',
      phone: 'field',
      header: 'Staff app',
      width: '16%',
      render: (p) =>
        p.enrolledOn ? (
          <span className="whitespace-nowrap">Enrolled {formatDate(p.enrolledOn, 'day')}</span>
        ) : (
          <span className="whitespace-nowrap text-muted">Not enrolled</span>
        ),
    },
    {
      key: 'invitation',
      phone: 'aside',
      header: 'Invitation',
      width: '15%',
      render: (p) => {
        const chip = INVITATION_CHIP[p.invitation.status];
        return (
          <Chip dot variant={chip.variant}>
            {chip.label}
          </Chip>
        );
      },
    },
    {
      key: 'invite',
      phone: 'end',
      header: <span className="sr-only">Invite</span>,
      width: '12%',
      align: 'right',
      render: (p) =>
        canInvite(p) ? (
          <Button
            size="sm"
            variant="secondary"
            icon={PaperPlaneTilt}
            onClick={() => setInviting(p)}
          >
            Invite<span className="sr-only"> {p.name}</span>
          </Button>
        ) : null,
    },
  ];

  return (
    <Card fill as="section" aria-label="Customers’ staff" className="min-w-0 pb-[28px]">
      <FilterTabs
        param="tab"
        aria-label="Customers’ staff by invitation"
        value={tab}
        defaultValue="all"
        items={CUSTOMER_STAFF_TABS.map((t) => ({
          value: t,
          label: CUSTOMER_STAFF_TAB_LABELS[t],
          count: matching.filter((p) => inCustomerStaffTab(p, t)).length,
        }))}
      />
      <ListToolbar
        grow
        className="mt-[14px]"
        search={
          <ListSearch
            surface="card"
            value={q}
            placeholder="Search name, role or customer"
            label="Search customers’ staff"
            className="min-w-[200px] flex-1"
          />
        }
      />
      <DataTable
        fill
        className="mt-[7px]"
        columns={columns}
        rows={pageSlice(shown, info)}
        rowSize="airy"
        getRowId={(p) => p.id}
        caption={`Customers’ staff, ${CUSTOMER_STAFF_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to open the person’s page.`}
        onRowClick={(p) => router.push(`${PATH}/${p.id}`)}
        empty={
          <ListEmptyState
            noun="staff"
            query={q}
            clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null }) }}
            filtered={tab !== 'all'}
            clearFilters={{ href: `${PATH}?group=customer` }}
            hasData={people.length > 0}
            noData={{
              description: 'Workers customers add in their app show here.',
              illustration: noDataIllustration,
            }}
          />
        }
      />
      <Pagination
        className="mt-2.5 pr-[2px]"
        noun="people"
        pathname={PATH}
        searchParams={searchParams}
        info={info}
      />
      <ModalPresence open={inviting !== null}>
        {inviting && (
          <InviteDialog key={inviting.id} person={inviting} onClose={() => setInviting(null)} />
        )}
      </ModalPresence>
    </Card>
  );
}
