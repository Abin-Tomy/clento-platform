'use client';

import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Copy, CopySimple, PencilSimple, Plus } from '@phosphor-icons/react/ssr';
import { Facts } from '@/components/detail/parts';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSelectedRow } from '@/components/list/useSelectedRow';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { SidePanel, useSheet } from '@/components/ui/SidePanel';
import { Switch } from '@/components/ui/Switch';
import { useToast } from '@/components/ui/Toast';
import type { PageMeta } from '@/config/pages';
import {
  DISCOUNT_TABS,
  DISCOUNT_TAB_LABELS,
  discountDates,
  discountMatches,
  discountStatus,
  mergeDiscounts,
} from '@/lib/data/discountRules';
import { formatINR, formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { Discount } from '@/types/discount';
import { DISCOUNT_CHIP } from './labels';

const PATH = '/discounts';
const PAGE_SIZE = 6;

/** "184", or "61 of 100". */
const usage = (d: Discount) =>
  d.usageLimit === null
    ? formatNumber(d.used)
    : `${formatNumber(d.used)} of ${formatNumber(d.usageLimit)}`;

/*
 * Discounts: every coupon code, newest first, and the selected one in the panel. URL state:
 * ?status= (all; active, scheduled, expired, off), ?q=, ?page= and ?d= (the code in the panel).
 */
export function DiscountsView({
  meta,
  discounts: stored,
  today,
  noDataIllustration,
}: {
  meta: PageMeta;
  discounts: Discount[];
  today: string;
  noDataIllustration: ReactNode;
}) {
  const params = useSearchParams();
  const { changes, freshId } = useSession();
  const discounts = useMemo(
    () => mergeDiscounts(stored, changes.discounts),
    [stored, changes.discounts],
  );
  const tab = parseEnum(params.get('status') ?? undefined, DISCOUNT_TABS) ?? 'all';
  const q = parseQuery(params.get('q') ?? undefined);
  const wanted = params.get('d');
  const sheet = useSheet(wanted !== null);
  const searchParams = Object.fromEntries(params.entries());

  const matching = discounts.filter((d) => discountMatches(d, q));
  const inTab = (t: (typeof DISCOUNT_TABS)[number]) =>
    matching.filter((d) => t === 'all' || discountStatus(d, today) === t);
  const shown = inTab(tab);
  const at = shown.findIndex((d) => d.id === wanted);
  const info = paginate(
    shown.length,
    params.get('page') === null && at >= 0
      ? Math.floor(at / PAGE_SIZE) + 1
      : parsePage(params.get('page') ?? undefined),
    PAGE_SIZE,
  );
  const rows = pageSlice(shown, info);
  const selected = rows.find((d) => d.id === wanted) ?? rows[0] ?? null;
  const { active, select } = useSelectedRow('d', selected?.id ?? null);
  // From the whole list, so a code switched off in the Active tab stays in the panel.
  const inPanel = discounts.find((d) => d.id === active) ?? selected;

  const columns: DataTableColumn<Discount>[] = [
    {
      key: 'code',
      header: 'Code',
      width: '19%',
      render: (d) => <span className="font-bold tracking-[0.02em]">{d.code}</span>,
    },
    {
      key: 'name',
      phone: 'plain',
      header: 'Name',
      render: (d) => (
        <span className="block">
          {d.name}
          <span className="block text-[11px] text-muted phone:ml-1.5 phone:inline">{d.tag}</span>
        </span>
      ),
    },
    {
      key: 'percentage',
      phone: 'field',
      header: 'Off',
      width: '9%',
      numeric: true,
      render: (d) => <span className="font-bold">{d.percentage}%</span>,
    },
    {
      key: 'used',
      phone: 'field',
      header: 'Used',
      width: '14%',
      numeric: true,
      render: (d) => <span className="whitespace-nowrap">{usage(d)}</span>,
    },
    {
      key: 'dates',
      phone: 'field',
      hideBelow: 740,
      header: 'Dates',
      width: '20%',
      render: (d) => <span className="whitespace-nowrap">{discountDates(d)}</span>,
    },
    {
      key: 'status',
      phone: 'aside',
      header: 'Status',
      width: '14%',
      render: (d) => {
        const chip = DISCOUNT_CHIP[discountStatus(d, today)];
        return (
          <Chip dot variant={chip.variant}>
            {chip.label}
          </Chip>
        );
      },
    },
  ];

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <Button href="/discounts/new">
              <Plus size={16} weight="bold" aria-hidden />
              Create discount
            </Button>
          }
        />
      }
    >
      <div className="@container mt-[3px] flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-[23px] @max-[960px]:[--row-active:transparent] @min-[960px]:grid-cols-[minmax(0,900fr)_minmax(0,376fr)] phone:gap-3.5">
          <Card fill as="section" aria-label="Discounts" className="min-w-0 pb-[28px]">
            <FilterTabs
              param="status"
              aria-label="Discounts by status"
              value={tab}
              defaultValue="all"
              items={DISCOUNT_TABS.map((t) => ({
                value: t,
                label: DISCOUNT_TAB_LABELS[t],
                count: inTab(t).length,
              }))}
            />
            <ListToolbar
              grow
              className="mt-[14px]"
              search={
                <ListSearch
                  surface="card"
                  value={q}
                  placeholder="Search code, name or tag"
                  label="Search discounts"
                  className="min-w-[200px] flex-1"
                />
              }
            />
            <DataTable
              fill
              className="mt-[7px]"
              columns={columns}
              rows={rows}
              rowSize="airy"
              freshId={freshId}
              getRowId={(d) => d.id}
              caption={`Discounts, ${DISCOUNT_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to see it in the panel.`}
              onRowClick={(d) => {
                select(d.id);
                sheet.open();
              }}
              activeId={active}
              empty={
                <ListEmptyState
                  noun="discounts"
                  query={q}
                  clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null }) }}
                  filtered={tab !== 'all'}
                  clearFilters={{ href: PATH }}
                  hasData={discounts.length > 0}
                  noData={{
                    description: 'Create a code customers can enter for a percentage off.',
                    illustration: noDataIllustration,
                  }}
                />
              }
            />
            <Pagination
              className="mt-2.5 pr-[2px]"
              noun="discounts"
              pathname={PATH}
              searchParams={{ ...searchParams, d: undefined }}
              info={info}
            />
          </Card>
          {inPanel && (
            <SidePanel sheet={sheet} title={inPanel.name}>
              <DiscountPanel key={inPanel.id} discount={inPanel} today={today} />
            </SidePanel>
          )}
        </div>
      </div>
    </PageFrame>
  );
}

function DiscountPanel({ discount: d, today }: { discount: Discount; today: string }) {
  const { saveDiscount } = useSession();
  const { toast } = useToast();
  const chip = DISCOUNT_CHIP[discountStatus(d, today)];

  async function copy() {
    try {
      await navigator.clipboard.writeText(d.code);
      toast({ title: `${d.code} copied` });
    } catch {
      toast({
        title: 'Could not copy',
        description: 'Select the code and copy it.',
        variant: 'error',
      });
    }
  }

  return (
    <Card
      fill
      as="aside"
      aria-labelledby="discount-panel-title"
      className="min-w-0 pt-[28px] pb-[26px] @min-[960px]:max-h-full @min-[960px]:self-start"
    >
      <CardBody className="pane-enter">
        <div className="flex items-start justify-between gap-3">
          <h2
            id="discount-panel-title"
            className="min-w-0 text-[20px] leading-[25px] font-bold tracking-[-0.02em]"
          >
            {d.name}
          </h2>
          <Chip dot variant={chip.variant}>
            {chip.label}
          </Chip>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-[24px] border border-dashed border-sky bg-frost-soft px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-[20px] leading-6 font-bold tracking-[0.03em] [overflow-wrap:anywhere]">
              {d.code}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {d.percentage}% off {d.category ?? 'the whole order'}
            </p>
          </div>
          <Button size="sm" variant="secondary" icon={Copy} onClick={copy}>
            Copy
          </Button>
        </div>

        <div className="mt-4">
          <Switch
            label="Customers can use it"
            checked={d.enabled}
            onCheckedChange={(enabled) => {
              saveDiscount({ ...d, enabled });
              toast({ title: enabled ? `${d.code} is on` : `${d.code} is off` });
            }}
          />
        </div>

        <Facts
          className="mt-2"
          items={[
            { label: 'Tag', value: d.tag },
            { label: 'Dates', value: discountDates(d) },
            {
              label: 'Minimum order',
              value: d.minimumOrder > 0 ? formatINR(d.minimumOrder) : 'None',
            },
            { label: 'Used', value: usage(d) },
            { label: 'Per customer', value: d.oncePerCustomer ? 'Once' : 'Any number of times' },
          ]}
        />

        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" icon={PencilSimple} href={`/discounts/new?edit=${d.id}`}>
            Edit
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={CopySimple}
            href={`/discounts/new?from=${d.id}`}
          >
            Duplicate
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
