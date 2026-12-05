/** One page of a paged list. Built by paginate() in src/lib/list. */
export interface PageInfo {
  /** Clamped to 1..pageCount. */
  page: number;
  /** At least 1, so an empty list still has page 1. */
  pageCount: number;
  pageSize: number;
  total: number;
  /** 1-based index of the first row on the page; 0 when total is 0. */
  from: number;
  /** 1-based index of the last row on the page; 0 when total is 0. */
  to: number;
}
