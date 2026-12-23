export type SortDirection = 'asc' | 'desc';

export interface SortState {
  field: string;
  direction: SortDirection;
}

export type FilterValues = Record<string, string>;

export interface TableQueryParams<TFilters extends FilterValues = FilterValues> {
  /** Zero-based page index matching Spring Data `Pageable`. */
  page: number;
  /** Number of items per page. */
  size: number;
  /** Optional sort state serialized in URL as `field,direction` (Spring format). */
  sort: SortState | null;
  /** Free-text search query. */
  search: string;
  /** Domain-specific URL-synced filter map. */
  filters: TFilters;
}

