import type { Metadata } from 'next';
import { ArrowUpRight, Plus, TrayArrowDown } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListFilterButton } from '@/components/list/ListFilterButton';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { ProductTable } from '@/components/products/ProductTable';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import {
  PRODUCT_SORTS,
  PRODUCT_TABS,
  PRODUCT_TAB_LABELS,
  getProductSummary,
  getProducts,
} from '@/lib/data/products';
import { formatNumber } from '@/lib/format';
import { hrefWith, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { ProductListQuery, ProductSort, ProductTab } from '@/types/product';

const meta = getPageMeta('/products');

export const metadata: Metadata = { title: meta.title };

const PATH = '/products';
/** 09-products: "Showing 1 to 6 of 86". */
const PAGE_SIZE = 6;

const SORT_LABELS: Record<ProductSort, string> = {
  'best-selling': 'Sort: Best selling',
  name: 'Sort: Name A to Z',
  'price-desc': 'Sort: Price high to low',
  'price-asc': 'Sort: Price low to high',
  'stock-asc': 'Sort: Stock low to high',
};

/*
 * URL state: ?status= (all), ?category= (all), ?vendor= (all), ?q=, ?sort= (best-selling) and
 * ?page= (1). Defaults stay out of the URL. Unknown values fall back to the default and a page
 * past the end shows the last page. The Status menu and the tabs share ?status=.
 */
export default async function ProductsPage({ searchParams }: PageProps<'/products'>) {
  const params = await searchParams;
  const summary = await getProductSummary();
  const query: ProductListQuery = {
    tab: parseEnum(params.status, PRODUCT_TABS) ?? 'all',
    category: parseEnum(params.category, summary.categories),
    vendor: parseEnum(params.vendor, summary.vendors),
    q: parseQuery(params.q),
    sort: parseEnum(params.sort, PRODUCT_SORTS) ?? 'best-selling',
    page: parsePage(params.page),
    pageSize: PAGE_SIZE,
  };
  const list = await getProducts(query);
  const { info } = list;

  const subtitle = `${formatNumber(summary.total)} products across ${formatNumber(
    summary.categories.length,
  )} categories. ${meta.subtitle}`;

  const filtered = query.q !== '' || query.category !== null || query.vendor !== null;
  const clearHref = hrefWith(PATH, params, {
    q: null,
    category: null,
    vendor: null,
    status: null,
    page: null,
  });
  const empty = (
    <ListEmptyState
      noun="products"
      query={query.q}
      clearSearch={{ href: hrefWith(PATH, params, { q: null, page: null }) }}
      filtered={filtered || query.tab !== 'all'}
      clearFilters={{ href: clearHref }}
      hasData={summary.total > 0}
      noData={{
        description: 'Add your first product or import a CSV.',
        illustration: <Illustration name="empty" height={96} />,
        action: <Button href="/products/new">Add product</Button>,
      }}
    />
  );

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={subtitle}
          spacing="tight"
          actions={
            <>
              {/* TODO(overlays): import products from a spreadsheet. */}
              <Button variant="secondary" icon={ArrowUpRight}>
                Import
              </Button>
              {/* TODO(export): download the current list as CSV. */}
              <Button variant="secondary" icon={TrayArrowDown}>
                Export
              </Button>
              <Button href="/products/new">
                <Plus size={16} weight="bold" aria-hidden />
                Add product
              </Button>
            </>
          }
        />
      }
    >
      {/* 09-products: the list card starts at y 140, like the stat row on Orders. */}
      <Card
        fill="stretch"
        as="section"
        aria-label="Products"
        className="mt-[3px] px-[28px] pt-[26px] pb-[28px]"
      >
        <FilterTabs
          param="status"
          aria-label="Products by status"
          value={query.tab}
          defaultValue="all"
          items={PRODUCT_TABS.map((tab) => ({
            value: tab,
            label: PRODUCT_TAB_LABELS[tab],
            count: list.counts[tab],
          }))}
        />
        <ListToolbar grow className="mt-3.5">
          <ListSearch
            surface="card"
            value={query.q}
            placeholder="Search products, SKU or vendor"
            label="Search products"
            className="min-w-[200px] flex-1"
          />
          <ListSelect
            surface="card"
            param="category"
            label="Category"
            value={query.category ?? 'all'}
            defaultValue="all"
            options={[
              { value: 'all', label: 'Category' },
              ...summary.categories.map((c) => ({ value: c, label: c })),
            ]}
          />
          <ListSelect
            surface="card"
            param="vendor"
            label="Vendor"
            value={query.vendor ?? 'all'}
            defaultValue="all"
            options={[
              { value: 'all', label: 'Vendor' },
              ...summary.vendors.map((v) => ({ value: v, label: v })),
            ]}
          />
          <ListSelect
            surface="card"
            param="status"
            label="Status"
            value={query.tab}
            defaultValue="all"
            options={PRODUCT_TABS.map((tab: ProductTab) => ({
              value: tab,
              label: tab === 'all' ? 'Status' : PRODUCT_TAB_LABELS[tab],
            }))}
          />
          {/* TODO(overlays): open the filters panel (price, stock, tags). */}
          <ListFilterButton surface="card" label="More filters" />
          <ListSelect
            surface="card"
            param="sort"
            label="Sort products"
            value={query.sort}
            defaultValue="best-selling"
            options={PRODUCT_SORTS.map((s) => ({ value: s, label: SORT_LABELS[s] }))}
          />
        </ListToolbar>

        <ProductTable
          key={hrefWith(PATH, params, {})}
          rows={list.rows}
          caption={`Products, ${PRODUCT_TAB_LABELS[query.tab]}, page ${info.page} of ${info.pageCount}`}
          empty={empty}
        />
        <Pagination
          className="mt-2.5 pr-[2px]"
          noun="products"
          pathname={PATH}
          searchParams={params}
          info={info}
        />
      </Card>
    </PageFrame>
  );
}
