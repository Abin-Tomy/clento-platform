'use client';

import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus } from '@phosphor-icons/react/ssr';
import { SectionTabs } from '@/components/list/SectionTabs';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useLiveAvailability, useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  PRODUCT_SORTS,
  PRODUCT_TABS,
  PRODUCT_TAB_LABELS,
  liveProducts,
  productList,
  productSummary,
} from '@/lib/data/productRules';
import { formatNumber } from '@/lib/format';
import { hrefWith, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { PageMeta } from '@/config/pages';
import type { IndexedProduct, ProductListQuery, ProductSort, ProductTab } from '@/types/product';
import type { VendorsData } from '@/types/vendor';
import { DeliveriesView } from './DeliveriesView';
import { ProductTable } from './ProductTable';

const PATH = '/products';
const VIEWS = ['products', 'deliveries'] as const;
/** 09-products: "Showing 1 to 6 of 86". */
const PAGE_SIZE = 6;

const SORT_LABELS: Record<ProductSort, string> = {
  'best-selling': 'Sort: Best selling',
  name: 'Sort: Name A to Z',
  'price-desc': 'Sort: Price high to low',
  'price-asc': 'Sort: Price low to high',
  'stock-asc': 'Sort: Stock low to high',
};

export interface ProductsViewProps {
  meta: PageMeta;
  products: IndexedProduct[];
  /** Vendors and the orders placed with them, for Deliveries. */
  vendors: VendorsData;
  noDataIllustration: ReactNode;
}

/** The page with the filters in the URL (below a Suspense boundary, so the page stays static). */
export function ProductsFromUrl(props: ProductsViewProps) {
  return <ProductsView {...props} search={useSearchParams().toString()} />;
}

/*
 * Two views, by ?view=: the products, and Deliveries (DeliveriesView), who brings the goods.
 * URL state of the products: ?status= (all), ?category= (all), ?vendor= (all), ?q=, ?sort= (best-selling) and
 * ?page= (1). Defaults stay out of the URL. Unknown values fall back to the default and a page
 * past the end shows the last page. The Status menu and the tabs share ?status=. Filtering
 * happens here, in the browser, so the list follows the products saved and the stock changed in
 * this session.
 */
export function ProductsView({
  meta,
  products: stored,
  vendors,
  noDataIllustration,
  search,
}: ProductsViewProps & { search: string }) {
  const params = new URLSearchParams(search);
  const { changes } = useSession();
  const stock = useLiveAvailability();
  const products = useMemo(
    () => liveProducts(stored, changes.products, stock),
    [stored, changes.products, stock],
  );
  const summary = useMemo(() => productSummary(products), [products]);
  const get = (key: string) => params.get(key) ?? undefined;
  const view = parseEnum(get('view'), VIEWS) ?? 'products';
  const searchParams = Object.fromEntries(params.entries());
  const query: ProductListQuery = {
    tab: parseEnum(get('status'), PRODUCT_TABS) ?? 'all',
    category: parseEnum(get('category'), summary.categories),
    vendor: parseEnum(get('vendor'), summary.vendors),
    q: parseQuery(get('q')),
    sort: parseEnum(get('sort'), PRODUCT_SORTS) ?? 'best-selling',
    page: parsePage(get('page')),
    pageSize: PAGE_SIZE,
  };
  const list = productList(products, query);
  const { info } = list;

  const subtitle = `${formatNumber(summary.total)} products across ${formatNumber(
    summary.categories.length,
  )} categories. ${meta.subtitle}`;

  const filtered = query.q !== '' || query.category !== null || query.vendor !== null;
  const clearHref = hrefWith(PATH, searchParams, {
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
      clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null }) }}
      filtered={filtered || query.tab !== 'all'}
      clearFilters={{ href: clearHref }}
      hasData={summary.total > 0}
      noData={{
        description: 'Add your first product or import a CSV.',
        illustration: noDataIllustration,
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
            <Button href="/products/new">
              <Plus size={16} weight="bold" aria-hidden />
              Add product
            </Button>
          }
        />
      }
      summary={
        <SectionTabs
          className="mt-[11px]"
          param="view"
          aria-label="Products views"
          value={view}
          items={[
            { value: 'products', label: 'Products' },
            { value: 'deliveries', label: 'Deliveries' },
          ]}
        />
      }
    >
      {view === 'deliveries' ? (
        <DeliveriesView data={vendors} noDataIllustration={noDataIllustration} />
      ) : (
        <Card
          fill="stretch"
          as="section"
          aria-label="Products"
          className="mt-3 px-[28px] pt-[26px] pb-[28px] phone:p-4"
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
          <ListToolbar
            grow
            className="mt-3.5"
            search={
              <ListSearch
                surface="card"
                value={query.q}
                placeholder="Search products, SKU or vendor"
                label="Search products"
                className="min-w-[200px] flex-1"
              />
            }
          >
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
            key={hrefWith(PATH, searchParams, {})}
            rows={list.rows}
            caption={`Products, ${PRODUCT_TAB_LABELS[query.tab]}, page ${info.page} of ${info.pageCount}`}
            empty={empty}
          />
          <Pagination
            className="mt-2.5 pr-[2px]"
            noun="products"
            pathname={PATH}
            searchParams={searchParams}
            info={info}
          />
        </Card>
      )}
    </PageFrame>
  );
}
