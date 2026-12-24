import type { DataGridSort, DataGridSortDirection } from './types';

export type FilterValues = Record<string, string>;

export interface TableQueryParams<TFilters extends FilterValues = FilterValues> {
  /** Zero-based page index matching Spring Data `Pageable`. */
  readonly page: number;
  /** Number of items per page. */
  readonly size: number;
  /** Optional sort state serialized in URL as `field,direction` (Spring format). */
  readonly sort: DataGridSort | null;
  /** Free-text search query. */
  readonly search: string;
  /** Domain-specific URL-synced filter map. */
  readonly filters: TFilters;
}

export interface TableParamsDefaults<TFilters extends FilterValues> {
  readonly page: number;
  readonly size: number;
  readonly allowedPageSizes: readonly number[];
  readonly sort: DataGridSort | null;
  readonly filters: TFilters;
}

export function parseSortParam(raw: string | null): DataGridSort | null {
  if (!raw) {
    return null;
  }
  const [field, dir] = raw.split(',');
  const trimmedField = field?.trim();
  if (!trimmedField) {
    return null;
  }
  const direction: DataGridSortDirection = dir === 'desc' ? 'desc' : 'asc';
  return { field: trimmedField, direction };
}

export function formatSortParam(sort: DataGridSort | null): string | undefined {
  if (!sort) {
    return undefined;
  }
  return `${sort.field},${sort.direction}`;
}

export function getNextSortState(
  current: DataGridSort | null,
  field: string,
): DataGridSort | null {
  if (!current || current.field !== field) {
    return { field, direction: 'asc' };
  }
  if (current.direction === 'asc') {
    return { field, direction: 'desc' };
  }
  return null;
}

export function parseTableSearchParams<TFilters extends FilterValues>(
  searchParams: Readonly<Pick<URLSearchParams, 'get'>>,
  defaults: TableParamsDefaults<TFilters>,
): TableQueryParams<TFilters> {
  const rawPage = searchParams.get('page');
  const parsedPage = rawPage !== null ? Number.parseInt(rawPage, 10) : defaults.page;
  const page = Number.isInteger(parsedPage) && parsedPage >= 0 ? parsedPage : defaults.page;

  const rawSize = searchParams.get('size');
  const parsedSize = rawSize !== null ? Number.parseInt(rawSize, 10) : defaults.size;
  const size = defaults.allowedPageSizes.includes(parsedSize) ? parsedSize : defaults.size;

  const rawSort = searchParams.get('sort');
  const sort = rawSort !== null ? parseSortParam(rawSort) : defaults.sort;

  const search = searchParams.get('search') ?? '';

  const filters = { ...defaults.filters };
  for (const key of Object.keys(defaults.filters) as Array<keyof TFilters>) {
    const rawValue = searchParams.get(String(key));
    if (rawValue !== null) {
      filters[key] = rawValue as TFilters[keyof TFilters];
    }
  }

  return { page, size, sort, search, filters };
}

export function serializeTableSearchParams<TFilters extends FilterValues>(
  params: TableQueryParams<TFilters>,
  defaults: TableParamsDefaults<TFilters>,
): URLSearchParams {
  const next = new URLSearchParams();

  if (params.page !== defaults.page && params.page > 0) {
    next.set('page', String(params.page));
  }

  if (params.size !== defaults.size) {
    next.set('size', String(params.size));
  }

  const serializedSort = formatSortParam(params.sort);
  const defaultSort = formatSortParam(defaults.sort);
  if (serializedSort && serializedSort !== defaultSort) {
    next.set('sort', serializedSort);
  } else if (!serializedSort && defaultSort) {
    next.set('sort', '');
  }

  const trimmedSearch = params.search.trim();
  if (trimmedSearch.length > 0) {
    next.set('search', trimmedSearch);
  }

  for (const key of Object.keys(defaults.filters) as Array<keyof TFilters>) {
    const value = params.filters[key];
    if (value && value !== defaults.filters[key]) {
      next.set(String(key), value);
    }
  }

  return next;
}
