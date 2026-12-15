'use client';

/* Stateful demos for the dev showcase. Inline sample values only (not mock data). */
import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { DownloadSimple, Trash, WarningCircle } from '@phosphor-icons/react/ssr';
import { ActionBar } from '@/components/form/ActionBar';
import { FormSection } from '@/components/form/FormSection';
import { MediaUploader, type MediaItem } from '@/components/form/MediaUploader';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { MetricCard, type MetricTone } from '@/components/ui/MetricCard';
import { Modal } from '@/components/ui/Modal';
import { TableCell } from '@/components/ui/TableCell';
import { useToast } from '@/components/ui/Toast';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListSearch } from '@/components/list/ListSearch';
import { ListFilterButton } from '@/components/list/ListFilterButton';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { SelectionBar } from '@/components/list/SelectionBar';
import { paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';

const METRICS: { id: string; label: string; value: string; delta: string; tone: MetricTone }[] = [
  {
    id: 'revenue',
    label: 'Total revenue',
    value: '₹18.4L',
    delta: '+12.6% vs previous 30 days',
    tone: 'dark',
  },
  { id: 'orders', label: 'Total orders', value: '412', delta: '+8.1%', tone: 'pale' },
  { id: 'bookings', label: 'Service bookings', value: '286', delta: '+4.3%', tone: 'graphite' },
  { id: 'customers', label: 'New customers', value: '37', delta: '-2.0%', tone: 'dark' },
];

export function MetricCardDemo() {
  const [selected, setSelected] = useState<string[]>(['revenue', 'orders', 'bookings']);
  return (
    <div className="grid grid-cols-4 gap-3">
      {METRICS.map((m) => (
        <MetricCard
          key={m.id}
          label={m.label}
          value={m.value}
          delta={m.delta}
          tone={m.tone}
          selected={selected.includes(m.id)}
          onClick={() =>
            setSelected((s) => (s.includes(m.id) ? s.filter((x) => x !== m.id) : [...s, m.id]))
          }
        />
      ))}
    </div>
  );
}

interface SampleRow {
  id: string;
  name: string;
  variant: string;
  image: string;
  status: 'Active' | 'Draft';
  stock: number;
  price: string;
}

const ROWS: SampleRow[] = [
  {
    id: 'p1',
    name: 'Floor cleaner',
    variant: '5 L can · 3 variants',
    image: '/mock/products/floor-cleaner.jpg',
    status: 'Active',
    stock: 184,
    price: '₹620',
  },
  {
    id: 'p2',
    name: 'Toilet cleaner',
    variant: '1 L bottle · 2 variants',
    image: '/mock/products/toilet-cleaner.jpg',
    status: 'Active',
    stock: 96,
    price: '₹210',
  },
  {
    id: 'p3',
    name: 'Garbage bags large',
    variant: 'Pack of 30 · 4 sizes',
    image: '/mock/products/garbage-bags.jpg',
    status: 'Draft',
    stock: 12,
    price: '₹265',
  },
];

const COLUMNS: DataTableColumn<SampleRow>[] = [
  {
    key: 'name',
    header: 'Product',
    render: (r) => <TableCell.Product title={r.name} subtitle={r.variant} imageSrc={r.image} />,
  },
  {
    key: 'status',
    header: 'Status',
    render: (r) => (
      <Chip variant={r.status === 'Active' ? 'accent' : 'neutral'} dot>
        {r.status}
      </Chip>
    ),
  },
  { key: 'stock', header: 'Inventory', numeric: true, render: (r) => `${r.stock} in stock` },
  { key: 'price', header: 'Price', numeric: true },
];

export function DataTableDemo() {
  const [selected, setSelected] = useState<string[]>(['p2']);
  const [clicked, setClicked] = useState<string | null>(null);
  return (
    <>
      <DataTable
        caption="Sample products"
        columns={COLUMNS}
        rows={ROWS}
        getRowId={(r) => r.id}
        rowSize="media"
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        onRowClick={(r) => setClicked(r.name)}
      />
      <p className="mt-3 text-[11px] text-muted" aria-live="polite">
        {selected.length} selected{clicked ? ` · last row clicked: ${clicked}` : ''}
      </p>
    </>
  );
}

/** SelectionBar above a DataTable with selectAll="outside" (09-products). */
export function SelectionBarDemo() {
  const [selected, setSelected] = useState<string[]>([]);
  const [last, setLast] = useState<string | null>(null);
  const all = selected.length === ROWS.length;
  return (
    <>
      <SelectionBar
        count={selected.length}
        total={ROWS.length}
        onToggleAll={() => setSelected(all ? [] : ROWS.map((r) => r.id))}
        toggleLabel="Select all sample products"
        actions={['Set as active', 'Archive'].map((label) => ({
          label,
          onClick: () => setLast(label),
        }))}
        aside={<span className="text-[11px] text-muted">Aside slot</span>}
      />
      <DataTable
        caption="Sample products with a selection bar"
        columns={COLUMNS}
        rows={ROWS}
        getRowId={(r) => r.id}
        rowSize="media"
        selectable
        selectAll="outside"
        selectedIds={selected}
        onSelectionChange={setSelected}
      />
      <p className="mt-3 text-[11px] text-muted" aria-live="polite">
        {last ? `Last action: ${last}` : 'Actions are disabled until a row is selected.'}
      </p>
    </>
  );
}

export function OverlayDemo() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap gap-2">
      <Button icon={Trash} variant="secondary" onClick={() => setOpen(true)}>
        Open modal
      </Button>
      <Button
        icon={DownloadSimple}
        onClick={() =>
          toast({
            title: 'Product saved',
            description: 'Floor cleaner 5 L is live',
            actionLabel: 'Undo',
            onAction: () => toast({ title: 'Change undone' }),
          })
        }
      >
        Show toast
      </Button>
      <Button
        icon={WarningCircle}
        variant="secondary"
        onClick={() =>
          toast({
            variant: 'error',
            title: 'Could not assign staff',
            description: 'Imran is on leave on that date',
            actionLabel: 'Undo',
          })
        }
      >
        Show error toast
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Archive 3 products?"
        description="They disappear from the store but keep their order history."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setOpen(false);
                toast({ title: '3 products archived', actionLabel: 'Undo' });
              }}
            >
              Archive
            </Button>
          </>
        }
      >
        You can restore archived products from the Archived tab at any time.
      </Modal>
    </div>
  );
}

export interface DemoSite {
  id: string;
  name: string;
  area: string;
  status: 'active' | 'paused' | 'closed';
}

const SITE_STATUSES = ['active', 'paused', 'closed'] as const;
const SITE_CHIP = { active: 'accent', paused: 'neutral', closed: 'dark' } as const;
const SITE_COLUMNS: DataTableColumn<DemoSite>[] = [
  { key: 'name', header: 'Site', render: (s) => <span className="font-semibold">{s.name}</span> },
  { key: 'area', header: 'Area' },
  {
    key: 'status',
    header: 'Status',
    render: (s) => (
      <Chip variant={SITE_CHIP[s.status]} dot>
        {s.status}
      </Chip>
    ),
  },
];

/**
 * The list-page pattern on a static page: reads the URL in the browser and filters fixed rows.
 * Real list pages read searchParams on the server and call src/lib/data instead.
 */
export function ListPatternDemo({ sites, empty }: { sites: DemoSite[]; empty: ReactNode }) {
  const params = useSearchParams();
  const get = (key: string) => params.get(key) ?? undefined;
  const view = get('view') === 'list' ? 'list' : 'board';
  const status = parseEnum(get('status'), SITE_STATUSES);
  const q = parseQuery(get('q'));
  const size = get('size') === '5' ? 5 : 3;

  const matching = sites.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));
  const inStatus = status ? matching.filter((s) => s.status === status) : matching;
  const info = paginate(inStatus.length, parsePage(get('page')), size);

  return (
    <div>
      <ListToolbar
        start={
          <FilterTabs
            param="view"
            aria-label="Demo view"
            variant="pill"
            value={view}
            defaultValue="board"
            items={[
              { value: 'board', label: 'Board' },
              { value: 'list', label: 'List' },
            ]}
          />
        }
      >
        <ListSearch value={q} placeholder="Search sites" className="w-[220px]" />
        <ListSelect
          param="size"
          label="Rows per page"
          value={String(size)}
          defaultValue="3"
          options={[
            { value: '3', label: '3 per page' },
            { value: '5', label: '5 per page' },
          ]}
        />
        <ListFilterButton label="Filters" />
      </ListToolbar>
      <div className="mt-4 rounded-[var(--radius-card-sm)] bg-mist p-5">
        <p className="mb-3 text-[11px] text-muted">
          surface=&quot;card&quot; inside a card-like box
        </p>
        <ListToolbar
          start={
            <FilterTabs
              param="status"
              aria-label="Site status"
              value={status ?? 'all'}
              defaultValue="all"
              items={[
                { value: 'all', label: 'All', count: matching.length },
                ...SITE_STATUSES.map((s) => ({
                  value: s,
                  label: s[0].toUpperCase() + s.slice(1),
                  count: matching.filter((m) => m.status === s).length,
                })),
              ]}
            />
          }
        >
          <ListSearch value={q} placeholder="Search sites" surface="card" className="w-[220px]" />
          <ListFilterButton label="More" surface="card" />
        </ListToolbar>
        <DataTable
          className="mt-3"
          columns={SITE_COLUMNS}
          rows={pageSlice(inStatus, info)}
          getRowId={(s) => s.id}
          caption="Demo sites"
          empty={empty}
        />
        <Pagination
          className="mt-3"
          info={info}
          noun="sites"
          pathname="/dev/components"
          searchParams={Object.fromEntries(params.entries())}
        />
      </div>
    </div>
  );
}

/** FormSection, ActionBar and MediaUploader together: type in a field to open the bar. */
export function FormPatternDemo({ illustration }: { illustration: ReactNode }) {
  const { toast } = useToast();
  const [name, setName] = useState('Sample product');
  const [price, setPrice] = useState('250');
  const [rate, setRate] = useState('18');
  const [images, setImages] = useState<MediaItem[]>([
    { id: 'a', src: '/mock/products/gloves.jpg', name: 'gloves.jpg' },
    { id: 'b', src: '/mock/products/phenyl.jpg', name: 'phenyl.jpg' },
  ]);
  const [saved, setSaved] = useState('Sample product|250|18');
  const dirty = `${name}|${price}|${rate}` !== saved;
  return (
    <div className="flex flex-col gap-4 rounded-[28px] bg-pale-soft p-4">
      <FormSection
        title="FormSection"
        description="Card with a title, an optional description and an action slot."
        action={<Chip>Action slot</Chip>}
      >
        <div className="grid grid-cols-3 gap-3">
          <Field spacing="none" label="Name (tone card)">
            {(p) => (
              <Input {...p} tone="card" value={name} onChange={(e) => setName(e.target.value)} />
            )}
          </Field>
          <Field spacing="none" label="Price (text prefix)">
            {(p) => (
              <Input
                {...p}
                tone="card"
                prefix="₹"
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            )}
          </Field>
          <Field spacing="none" label="Rate (fit + suffix)">
            {(p) => (
              <Input
                {...p}
                tone="card"
                fit
                suffix="%"
                inputMode="decimal"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
              />
            )}
          </Field>
        </div>
      </FormSection>
      <FormSection title="MediaUploader">
        <MediaUploader
          label="Images"
          items={images}
          onChange={setImages}
          illustration={illustration}
          maxFiles={4}
          hint="Up to 4 here. JPEG, PNG or WebP up to 5 MB. Nothing is uploaded."
        />
      </FormSection>
      <ActionBar open={dirty} message="Unsaved changes">
        <Button variant="secondary" onClick={() => setName(saved.split('|')[0])}>
          Reset name
        </Button>
        <Button
          variant="accent"
          onClick={() => {
            setSaved(`${name}|${price}|${rate}`);
            toast({ title: 'Saved (demo)' });
          }}
        >
          Save
        </Button>
      </ActionBar>
      {!dirty && (
        <p className="text-[11px] text-muted">Edit a field to show the sticky ActionBar.</p>
      )}
    </div>
  );
}
