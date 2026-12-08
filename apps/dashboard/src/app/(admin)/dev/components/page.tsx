import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import {
  CalendarCheck,
  CaretDown,
  DotsThree,
  DownloadSimple,
  Drop,
  Plus,
  Sparkle,
  UsersThree,
  Tray,
  CurrencyInr,
  MagnifyingGlass,
} from '@phosphor-icons/react/ssr';
import { LineChart, type LineChartPoint } from '@/components/charts/LineChart';
import { niceTicks } from '@/components/charts/scale';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { Avatar, type AvatarSize, type AvatarTone } from '@/components/ui/Avatar';
import { AvatarGroup } from '@/components/ui/AvatarGroup';
import { Button, IconButton } from '@/components/ui/Button';
import { Card, CardDark, CardHeader, CardSm } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { ILLUSTRATIONS, Illustration } from '@/components/ui/Illustration';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { StatCard } from '@/components/ui/StatCard';
import { Switch } from '@/components/ui/Switch';
import { Tabs } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import {
  DataTableDemo,
  FormPatternDemo,
  SelectionBarDemo,
  ListPatternDemo,
  MetricCardDemo,
  OverlayDemo,
  type DemoSite,
} from './_demos';
import { OverlayTriggersDemo, SkeletonDemo, ToastVariantsDemo } from './_overlayDemos';

export const metadata: Metadata = { title: 'Components', robots: { index: false } };

const CHIP_VARIANTS: ChipVariant[] = ['neutral', 'accent', 'dark', 'success', 'danger', 'warning'];
const AVATAR_SIZES: AvatarSize[] = [24, 32, 40, 52];
const AVATAR_TONES: AvatarTone[] = ['ink', 'lavender', 'mist', 'violet', 'graphite', 'white'];

/*
 * Small fixed dataset for the LineChart demo, kept in this file on purpose: the showcase must
 * not read src/mocks. Values in rupees; secondary is an order count.
 */
const DEMO_DAYS = [
  ['1 Dec', 42000, 39000, 22],
  ['2 Dec', 45500, 41000, 26],
  ['3 Dec', 44000, 43500, 24],
  ['4 Dec', 51000, 42000, 31],
  ['5 Dec', 48500, 44000, 28],
  ['6 Dec', 39500, 40500, 19],
  ['7 Dec', 53000, 45000, 34],
  ['8 Dec', 56500, 47500, 36],
  ['9 Dec', 52000, 46000, 30],
  ['10 Dec', 58000, 48000, 38],
] as const;
const DEMO_TICKS = niceTicks(Math.max(...DEMO_DAYS.map((d) => Math.max(d[1], d[2])))).map(
  (value) => ({ value, label: value === 0 ? '0' : `₹${value / 1000}K` }),
);
const DEMO_POINTS: LineChartPoint[] = DEMO_DAYS.map(([day, revenue, previous, orders], i) => ({
  key: day,
  xLabel: i % 3 === 0 ? day : undefined,
  primary: revenue,
  comparison: previous,
  secondary: orders,
  tooltip: {
    title: `${day} 2026`,
    primary: `₹${revenue.toLocaleString('en-IN')} revenue`,
    secondary: `${orders} orders`,
  },
}));

/* Fixed sample rows for the list-pattern demo (not mock data, not from src/mocks). */
const DEMO_SITES: DemoSite[] = [
  { id: 'site-01', name: 'Banjara Heights', area: 'Banjara Hills', status: 'active' },
  { id: 'site-02', name: 'Cyber Gateway', area: 'HITEC City', status: 'active' },
  { id: 'site-03', name: 'Lakeview Towers', area: 'Kondapur', status: 'paused' },
  { id: 'site-04', name: 'Mindspace Block C', area: 'Madhapur', status: 'active' },
  { id: 'site-05', name: 'Necklace Road Offices', area: 'Khairatabad', status: 'closed' },
  { id: 'site-06', name: 'Orion Mall', area: 'Gachibowli', status: 'active' },
  { id: 'site-07', name: 'Pearl Residency', area: 'Begumpet', status: 'paused' },
  { id: 'site-08', name: 'Skyline Clinic', area: 'Jubilee Hills', status: 'active' },
];

function Section({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <Card as="section" className={wide ? 'col-span-2' : undefined}>
      <CardHeader title={title} />
      {children}
    </Card>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 not-last:mb-4">
      <span className="w-24 shrink-0 text-[11px] text-muted">{label}</span>
      {children}
    </div>
  );
}

/** Dev-only showcase of every shared UI component. Returns 404 in production builds. */
const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'value', label: 'Highest value' },
];
const CITY_OPTIONS = [
  'Ahmedabad',
  'Bengaluru',
  'Bhopal',
  'Chandigarh',
  'Chennai',
  'Coimbatore',
  'Delhi',
  'Goa',
  'Guwahati',
  'Hyderabad',
  'Indore',
  'Jaipur',
  'Kochi',
  'Kolkata',
  'Lucknow',
  'Mumbai',
  'Mysuru',
  'Nagpur',
  'Nashik',
  'Patna',
  'Pune',
  'Surat',
  'Thiruvananthapuram',
  'Vadodara',
  'Visakhapatnam',
].map((name) => ({ value: name.toLowerCase(), label: name }));

export default function ComponentsShowcasePage() {
  if (process.env.NODE_ENV === 'production') notFound();

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb="Dev / Components"
          title="Components"
          subtitle="Every shared UI component in every variant and state. Development only, not in the nav."
        />
      }
    >
      <div className="grid grid-cols-2 gap-[var(--card-gap)]">
        <Section title="Button" wide>
          <Row label="primary">
            <Button>Save product</Button>
            <Button icon={Plus}>Add product</Button>
            <Button size="sm">Small</Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
          </Row>
          <Row label="secondary">
            <Button variant="secondary" icon={DownloadSimple}>
              Export
            </Button>
            <Button variant="secondary" size="sm">
              Small
            </Button>
            <Button variant="secondary" loading>
              Loading
            </Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
          </Row>
          <Row label="ghost">
            <Button variant="ghost">Previous</Button>
            <Button variant="ghost" size="sm">
              Next
            </Button>
            <Button variant="ghost" disabled>
              Disabled
            </Button>
          </Row>
          <Row label="accent">
            <Button variant="accent" icon={Sparkle}>
              Assign staff
            </Button>
            <Button variant="accent" size="sm">
              Small
            </Button>
            <Button variant="accent" disabled>
              Disabled
            </Button>
          </Row>
          <Row label="as link">
            <Button href="/overview">Go to overview</Button>
            <Button href="/overview" variant="secondary" disabled>
              Disabled link
            </Button>
          </Row>
          <Row label="IconButton">
            <IconButton icon={CalendarCheck} aria-label="Bookings" />
            <IconButton icon={Tray} aria-label="Orders" variant="ink" />
            <IconButton icon={DotsThree} weight="bold" aria-label="More" size="sm" />
            <IconButton icon={Plus} weight="bold" aria-label="Add" size="sm" variant="ink" />
            <IconButton icon={CaretDown} weight="bold" aria-label="Disabled" disabled />
          </Row>
        </Section>

        <Section title="Chip">
          <Row label="with dot">
            {CHIP_VARIANTS.map((v) => (
              <Chip key={v} variant={v} dot>
                {v}
              </Chip>
            ))}
          </Row>
          <Row label="plain">
            {CHIP_VARIANTS.map((v) => (
              <Chip key={v} variant={v}>
                {v}
              </Chip>
            ))}
          </Row>
          <Row label="size compact">
            {CHIP_VARIANTS.map((v) => (
              <Chip key={v} variant={v} size="compact">
                {v}
              </Chip>
            ))}
          </Row>
        </Section>

        <Section title="Avatar and AvatarGroup">
          {AVATAR_TONES.map((tone) => (
            <Row key={tone} label={tone}>
              {AVATAR_SIZES.map((size) => (
                <Avatar key={size} name="Ravi Kumar" tone={tone} size={size} />
              ))}
            </Row>
          ))}
          <Row label="mist on mist">
            <span className="inline-flex items-center gap-3 rounded-full bg-mist p-2">
              {AVATAR_SIZES.map((size) => (
                <Avatar key={size} name="Ravi Kumar" tone="mist" size={size} />
              ))}
            </span>
          </Row>
          <Row label="group">
            <AvatarGroup
              people={[
                { name: 'Ravi Kumar', tone: 'ink' },
                { name: 'Nagma Rao', tone: 'lavender' },
                { name: 'Lakshmi Prasad', tone: 'mist' },
                { name: 'Imran Shaikh', tone: 'ink' },
                { name: 'Anil Das' },
                { name: 'Sunita Reddy' },
              ]}
              max={4}
              size={40}
            />
            <AvatarGroup
              people={[{ name: 'Ravi Kumar' }, { name: 'Nagma Rao', tone: 'lavender' }]}
              size={24}
            />
          </Row>
          <Row label="group 52">
            <AvatarGroup
              people={[
                { name: 'Ravi Kumar', tone: 'ink' },
                { name: 'Nagma Reddy', tone: 'violet' },
                { name: 'Lakshmi Prasad', tone: 'lavender' },
                { name: 'Imran Shaikh', tone: 'graphite' },
                { name: 'Sunitha Rao' },
                { name: 'Venkatesh Goud' },
              ]}
              max={4}
              size={52}
            />
          </Row>
        </Section>

        <Section title="Card, CardSm, CardDark" wide>
          <div className="grid grid-cols-3 gap-[var(--card-gap)]">
            <Card>
              <CardHeader title="Staff on duty" action={{ label: 'View all', href: '/staff' }} />
              <p className="text-xs text-muted">Card: large radius, token padding.</p>
            </Card>
            <CardSm>
              <CardHeader title="Small card" />
              <p className="text-xs text-muted">CardSm: 28px radius.</p>
            </CardSm>
            <CardDark>
              <CardHeader title="Dark card" />
              <p className="text-xs text-white/60">CardDark: ink to dark-end gradient.</p>
            </CardDark>
            <Card padded={false} className="col-span-3 overflow-hidden">
              <p className="p-4 text-xs text-muted">Card padded=false (content sets its own).</p>
            </Card>
          </div>
        </Section>

        <Section title="StatCard" wide>
          <div className="grid grid-cols-4 gap-3">
            <StatCard
              label="Daily housekeeping"
              value="142"
              icon={Sparkle}
              footnote="bookings this month"
            />
            <StatCard label="Orders today" value="48" delta="+12%" />
            <StatCard label="Orders to pack" value="12" delta="-3" trend="down" />
            <StatCard
              label="Deep cleaning"
              value="48"
              icon={Drop}
              delta="+14%"
              footnote="bookings"
              variant="dark"
            />
          </div>
          <p className="mt-5 mb-2 text-[11px] text-muted">
            shape=&quot;compact&quot; (07-orders: 75px, delta centred on the value)
          </p>
          <div className="grid grid-cols-4 gap-[23px]">
            <StatCard shape="compact" label="Orders today" value="48" delta="+6.7%" />
            <StatCard shape="compact" label="Orders to pack" value="12" delta="-3" trend="down" />
            <StatCard shape="compact" label="Avg order value" value="₹827" delta="+5.4%" />
            <StatCard shape="compact" label="Delivered on time" value="94%" delta="+1.5%" />
          </div>
          <p className="mt-5 mb-2 text-[11px] text-muted">shape=&quot;tile&quot; (03-overview)</p>
          <div className="grid grid-cols-3 gap-[14px]">
            <StatCard
              shape="tile"
              label="Daily housekeeping"
              value="142"
              icon={Sparkle}
              footnote="bookings this month"
            />
            <StatCard
              shape="tile"
              variant="dark"
              label="Deep cleaning"
              value="48"
              icon={Drop}
              footnote="bookings, +14%"
            />
            <StatCard
              shape="tile"
              label="Washroom care"
              value="51"
              icon={UsersThree}
              footnote="bookings, +2.0%"
            />
          </div>
        </Section>

        <Section title="MetricCard (click to toggle, aria-pressed)" wide>
          <MetricCardDemo />
        </Section>

        <Section title="Form controls">
          <Field label="Title" hint="Shown to customers in the app.">
            {(p) => <Input {...p} defaultValue="Floor cleaner 5 L" />}
          </Field>
          <Field label="Price">
            {(p) => <Input {...p} prefixIcon={CurrencyInr} inputMode="decimal" placeholder="620" />}
          </Field>
          <Field label="SKU" error="This SKU is already used by Floor cleaner 1 L.">
            {(p) => <Input {...p} defaultValue="FC-1L" />}
          </Field>
          <Field label="Barcode (disabled)">
            {(p) => <Input {...p} defaultValue="8901234567890" disabled />}
          </Field>
          <Field label="Description">
            {(p) => (
              <Textarea
                {...p}
                defaultValue="Concentrated floor cleaner for tiles, marble and vitrified floors."
              />
            )}
          </Field>
          <Field label="Status">
            {(p) => (
              <Select {...p} defaultValue="active">
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </Select>
            )}
          </Field>
          <Field label="Search">
            {(p) => <SearchInput {...p} placeholder="Search products, SKU or vendor" shortcut />}
          </Field>
        </Section>

        <Section title="Select (custom dropdown: click, Enter, Space or ArrowDown opens)" wide>
          <div className="grid grid-cols-4 gap-x-6 gap-y-[18px]">
            <Field label="Default" spacing="none">
              {(p) => (
                <Select
                  {...p}
                  defaultValue=""
                  options={STATUS_OPTIONS}
                  placeholder="Select status"
                />
              )}
            </Field>
            <Field label="Selected" spacing="none">
              {(p) => <Select {...p} defaultValue="draft" options={STATUS_OPTIONS} />}
            </Field>
            <Field label="Disabled" spacing="none">
              {(p) => <Select {...p} defaultValue="active" options={STATUS_OPTIONS} disabled />}
            </Field>
            <Field label="Error" error="Choose a status before saving." spacing="none">
              {(p) => (
                <Select
                  {...p}
                  defaultValue=""
                  options={STATUS_OPTIONS}
                  placeholder="Select status"
                />
              )}
            </Field>
            <Field label="Prefix label" spacing="none">
              {(p) => (
                <Select {...p} defaultValue="newest" options={SORT_OPTIONS} prefixLabel="Sort" />
              )}
            </Field>
            <Field label="Long list (scrolls, type to jump)" spacing="none">
              {(p) => <Select {...p} defaultValue="hyderabad" options={CITY_OPTIONS} />}
            </Field>
            <Field label="Disabled option" spacing="none">
              {(p) => (
                <Select {...p} defaultValue="all">
                  <option value="all">All cities</option>
                  <option value="hyderabad">Hyderabad</option>
                  <option value="pune" disabled>
                    Pune (planned)
                  </option>
                </Select>
              )}
            </Field>
            <CardSm>
              <Field label="Card tone" spacing="none">
                {(p) => (
                  <Select {...p} tone="card" defaultValue="active" options={STATUS_OPTIONS} />
                )}
              </Field>
            </CardSm>
          </div>
          {/* Open: a static open state; the popup sits in the top layer. */}
          <div className="mt-[18px] h-[200px] w-[240px]">
            <Field label="Open" spacing="none">
              {(p) => <Select {...p} defaultValue="draft" options={STATUS_OPTIONS} defaultOpen />}
            </Field>
          </div>
        </Section>

        <Section title="Checkbox and Switch">
          <Row label="checkbox">
            <Checkbox aria-label="Unchecked" />
            <Checkbox aria-label="Checked" defaultChecked />
            <Checkbox aria-label="Indeterminate" indeterminate />
            <Checkbox aria-label="Disabled" disabled />
            <Checkbox aria-label="Disabled checked" disabled defaultChecked />
          </Row>
          <Row label="size sm (16px, table rows)">
            <Checkbox size="sm" aria-label="Small unchecked" />
            <Checkbox size="sm" aria-label="Small checked" defaultChecked />
            <Checkbox size="sm" aria-label="Small indeterminate" indeterminate />
          </Row>
          <Row label="with label">
            <Checkbox label="Visible in the customer app" defaultChecked />
          </Row>
          <Row label="switch">
            <Switch aria-label="Off" />
            <Switch aria-label="On" defaultChecked />
            <Switch aria-label="Disabled off" disabled />
            <Switch aria-label="Disabled on" disabled defaultChecked />
          </Row>
          <Row label="with label">
            <Switch label="Email me about low stock" defaultChecked />
          </Row>

          <div className="mt-8">
            <CardHeader title="ProgressBar" as="h3" />
            <div className="flex flex-col gap-3">
              <ProgressBar value={62} aria-label="Daily housekeeping share" />
              <ProgressBar value={19} aria-label="Deep cleaning share" />
              <ProgressBar value={64} tone="violet" aria-label="Repeat customers" />
              <ProgressBar value={0} aria-label="Empty" />
            </div>
          </div>
        </Section>

        <Section title="Tabs (arrow keys move between tabs)" wide>
          <Tabs
            aria-label="Order status"
            items={[
              {
                id: 'all',
                label: 'All',
                count: 412,
                panel: <p className="text-xs text-muted">All orders panel.</p>,
              },
              {
                id: 'pack',
                label: 'To pack',
                count: 12,
                panel: <p className="text-xs text-muted">To pack panel.</p>,
              },
              {
                id: 'delivery',
                label: 'Out for delivery',
                count: 9,
                panel: <p className="text-xs text-muted">Out for delivery panel.</p>,
              },
              { id: 'delivered', label: 'Delivered', count: 368, panel: null },
              { id: 'unpaid', label: 'Unpaid', count: 17, panel: null },
              { id: 'returns', label: 'Returns', count: 6, disabled: true, panel: null },
            ]}
          />
          <div className="mt-5">
            <Tabs
              aria-label="Analytics breakdown"
              items={[
                { id: 'services', label: 'Services' },
                { id: 'products', label: 'Products' },
                { id: 'customers', label: 'Customers' },
                { id: 'staff', label: 'Staff' },
              ]}
            />
          </div>
          <div className="mt-5">
            <Tabs
              aria-label="Demo view"
              variant="pill"
              items={[
                { id: 'board', label: 'Board' },
                { id: 'list', label: 'List' },
                { id: 'calendar', label: 'Calendar' },
                { id: 'map', label: 'Map', disabled: true },
              ]}
            />
          </div>
          <div className="mt-5 rounded-[var(--radius-card-sm)] bg-mist p-5">
            <Tabs
              aria-label="Demo range"
              variant="segmented"
              leading={
                <h3 className="text-[16px] font-bold">
                  variant=&quot;segmented&quot; with leading
                </h3>
              }
              panelClassName="mt-3"
              items={[
                {
                  id: 'weekly',
                  label: 'Weekly',
                  panel: <p className="text-xs text-muted">Weekly panel.</p>,
                },
                {
                  id: 'monthly',
                  label: 'Monthly',
                  panel: <p className="text-xs text-muted">Monthly panel.</p>,
                },
              ]}
            />
          </div>
        </Section>

        <Section
          title="LineChart with ChartHover (hover, or focus the plot and use arrow keys)"
          wide
        >
          <div className="max-w-[690px]">
            <LineChart
              points={DEMO_POINTS}
              yTicks={DEMO_TICKS}
              secondaryMax={niceTicks(38, 1, 2)[1]}
              summary="Demo revenue, 1 to 10 Dec 2026: ₹39.5K to ₹58K a day against ₹39K to ₹48K the week before. Orders 19 to 38 a day."
              exploreLabel="Demo revenue and orders. Use the arrow keys to move between days."
              table={{
                caption: 'Demo revenue and orders, 1 to 10 Dec 2026',
                head: ['Date', 'Revenue', 'Previous', 'Orders'],
                rows: DEMO_DAYS.map(([day, revenue, previous, orders]) => [
                  day,
                  `₹${revenue.toLocaleString('en-IN')}`,
                  `₹${previous.toLocaleString('en-IN')}`,
                  String(orders),
                ]),
              }}
            />
          </div>
        </Section>

        <Section title="PageHeader spacing" wide>
          <p className="mb-2 text-[11px] text-muted">
            spacing=&quot;tight&quot; with hideTitle: 8px from the breadcrumb row to the content
            (03-overview). The default leaves the 22px card gap.
          </p>
          <div className="grid grid-cols-2 gap-[var(--card-gap)]">
            <div className="rounded-[var(--radius-card-sm)] border border-dashed border-control-border p-3">
              <PageHeader
                breadcrumb="Dev / Tight"
                title="Tight example"
                subtitle=""
                hideTitle
                spacing="tight"
              />
              <div className="h-10 rounded-xl bg-pale" />
            </div>
            <div className="rounded-[var(--radius-card-sm)] border border-dashed border-control-border p-3">
              <PageHeader
                breadcrumb="Dev / Default"
                title="Default example"
                subtitle=""
                hideTitle
              />
              <div className="h-10 rounded-xl bg-pale" />
            </div>
          </div>
        </Section>

        <Section
          title="DataTable (default rows 51px, media rows 76px; SelectionBar with selectAll outside)"
          wide
        >
          <DataTable
            caption="Sample orders"
            columns={[
              {
                key: 'order',
                header: 'Order',
                render: (r) => <b className="font-bold">#{r.order}</b>,
              },
              { key: 'customer', header: 'Customer' },
              {
                key: 'payment',
                header: 'Payment',
                render: (r) => (
                  <Chip variant={r.payment === 'Paid' ? 'accent' : 'neutral'} dot>
                    {r.payment}
                  </Chip>
                ),
              },
              { key: 'total', header: 'Total', numeric: true },
            ]}
            rows={[
              {
                id: '1048',
                order: '1048',
                customer: 'Aurum Business Centre',
                payment: 'Paid',
                total: '₹18,420',
              },
              {
                id: '1047',
                order: '1047',
                customer: 'Sri Sai Hospitals',
                payment: 'Pending',
                total: '₹24,150',
              },
            ]}
            getRowId={(r) => r.id}
          />
          <div className="mt-6">
            <DataTableDemo />
          </div>
          <div className="mt-6">
            <SelectionBarDemo />
          </div>
          <div className="mt-6">
            <DataTable
              caption="Empty table"
              columns={[
                { key: 'name', header: 'Product' },
                { key: 'price', header: 'Price', numeric: true },
              ]}
              rows={[] as { id: string; name: string; price: string }[]}
              getRowId={(r) => r.id}
              empty="No products match these filters."
            />
          </div>
        </Section>

        <Section
          title="List pattern (URL-bound: FilterTabs, ListToolbar, ListSearch, ListSelect, Pagination; plus ListFilterButton)"
          wide
        >
          <p className="mb-4 text-xs text-muted">
            Every control writes to this page&apos;s URL (?view=, ?status=, ?q=, ?size=, ?page=), so
            reload and back/forward restore it. Eight fixed sample rows, filtered in the browser
            here; real pages filter on the server.
          </p>
          <Suspense fallback={<p className="text-xs text-muted">Loading the demo…</p>}>
            <ListPatternDemo
              sites={DEMO_SITES}
              empty={
                <EmptyState
                  as="h3"
                  icon={MagnifyingGlass}
                  title="No sites match"
                  description="Clear the search or pick another status."
                />
              }
            />
          </Suspense>
        </Section>

        <Section title="Illustration">
          <div className="flex flex-wrap items-end gap-6">
            {ILLUSTRATIONS.map((name) => (
              <figure key={name} className="flex flex-col items-center gap-2">
                <Illustration name={name} height={72} />
                <figcaption className="text-[11px] text-muted">{name}</figcaption>
              </figure>
            ))}
            <figure className="flex flex-col items-center gap-2">
              <Illustration name="secure-login" height={72} tone="login" />
              <figcaption className="text-[11px] text-muted">secure-login, tone login</figcaption>
            </figure>
          </div>
        </Section>

        <Section title="EmptyState and ListEmptyState" wide>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <EmptyState
                title="No products yet"
                description="Add your first product or import a CSV."
                illustration={<Illustration name="empty" height={96} />}
                action={<Button href="/products/new">Add product</Button>}
                as="h3"
              />
            </Card>
            <Card>
              <ListEmptyState
                noun="products"
                query="zzz"
                clearSearch={{ href: '/dev/components' }}
                filtered={false}
                hasData
                noData={{ description: '' }}
              />
            </Card>
            <Card>
              <ListEmptyState
                noun="products"
                query=""
                filtered
                clearFilters={{ href: '/dev/components' }}
                hasData
                noData={{ description: '' }}
              />
            </Card>
          </div>
        </Section>

        <Section title="Form pattern: FormSection, ActionBar, MediaUploader" wide>
          <FormPatternDemo illustration={<Illustration name="image-upload" height={52} />} />
        </Section>

        <Section title="Modal and Toast" wide>
          <OverlayDemo />
        </Section>

        <Section title="Overlays: Menu, city switcher, notifications, quick search" wide>
          <OverlayTriggersDemo />
        </Section>

        <Section title="Toast variants" wide>
          <ToastVariantsDemo />
        </Section>

        <Section title="Skeleton (loading state)" wide>
          <SkeletonDemo />
        </Section>
      </div>
    </PageFrame>
  );
}
