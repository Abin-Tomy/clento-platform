'use client';

import { useState } from 'react';
import { CheckCircle, HandArrowDown } from '@phosphor-icons/react/ssr';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatNumber } from '@/lib/format';
import type { StoreItem } from '@/types/store';

/**
 * For the store's manager: what the store should ask for: every product below its minimum, how many units would bring it
 * back to twice that, and whether the warehouses have them. Tick the ones to ask for.
 */
export function RestockList({
  items,
  warehouse,
  onAsk,
}: {
  items: StoreItem[];
  /** Units available in the warehouses, by product id. */
  warehouse: Map<string, number>;
  onAsk: (items: StoreItem[]) => void;
}) {
  // Everything is asked for unless it is unticked.
  const [skipped, setSkipped] = useState<string[]>([]);
  const chosen = items.filter((i) => !skipped.includes(i.product.id));

  const columns: DataTableColumn<StoreItem>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (i) => (
        <span className="block">
          <span className="block font-semibold">{i.product.name}</span>
          <span className="block text-[11px] text-muted">{i.product.unit}</span>
        </span>
      ),
    },
    {
      key: 'onHand',
      phone: 'field',
      header: 'On hand',
      width: '13%',
      numeric: true,
      render: (i) => <span className="font-bold">{formatNumber(i.onHand)}</span>,
    },
    {
      key: 'minimum',
      phone: 'field',
      header: 'Minimum',
      width: '13%',
      numeric: true,
      render: (i) => formatNumber(i.minimum),
    },
    {
      key: 'suggested',
      phone: 'field',
      header: 'Suggested',
      width: '14%',
      numeric: true,
      render: (i) => <span className="font-bold">{formatNumber(i.suggested)}</span>,
    },
    {
      key: 'warehouse',
      phone: 'plain',
      header: 'In the warehouses',
      width: '24%',
      render: (i) => {
        const units = warehouse.get(i.product.id);
        if (units === undefined)
          return <span className="text-muted">Not stocked: buy locally</span>;
        return units >= i.suggested ? (
          `${formatNumber(units)} available`
        ) : (
          <span className="text-status-amber">Only {formatNumber(units)} available</span>
        );
      },
    },
  ];

  if (items.length === 0)
    return (
      <Card className="mt-3">
        <EmptyState
          icon={CheckCircle}
          title="Nothing to ask for"
          description="Every product in this store is at or above its minimum."
        />
      </Card>
    );

  return (
    <Card fill as="section" aria-label="Restock suggestions" className="mt-3 min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">
          Below their minimum. Suggested brings each back to twice the minimum.
        </p>
        <Button
          size="sm"
          icon={HandArrowDown}
          disabled={chosen.length === 0}
          onClick={() => onAsk(chosen)}
        >
          Request {formatNumber(chosen.length)} {chosen.length === 1 ? 'product' : 'products'}
        </Button>
      </div>
      <DataTable
        fill
        columns={columns}
        rows={items}
        rowSize="airy"
        selectable
        selectByRow
        selectedIds={chosen.map((i) => i.product.id)}
        onSelectionChange={(ids) =>
          setSkipped(items.map((i) => i.product.id).filter((id) => !ids.includes(id)))
        }
        getRowId={(i) => i.product.id}
        getRowLabel={(i) => i.product.name}
        caption="Restock suggestions. Tick the products to ask for."
      />
    </Card>
  );
}
