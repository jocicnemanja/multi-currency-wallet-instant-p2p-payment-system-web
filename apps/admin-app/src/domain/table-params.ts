import type { FilterValues, SortDirection, SortState, TableQueryParams } from '../types/table';

export interface TableParamsDefaults<TFilters extends FilterValues> {
  page: number;
  size: number;
  allowedPageSizes: readonly number[];
  sort: SortState | null;
  filters: TFilters;
}

export const DEFAULT_PAGE_SIZES = [5, 10, 20, 50] as const;

export function parseSortParam(raw: string | null): SortState | null {
  if (!raw) {
    return null;
  }
  const [field, dir] = raw.split(',');
  const trimmedField = field?.trim();
  if (!trimmedField) {
    return null;
  }
  const direction: SortDirection = dir === 'desc' ? 'desc' : 'asc';
  return { field: trimmedField, direction };
}

export function formatSortParam(sort: SortState | null): string | undefined {
  if (!sort) {
    return undefined;
  }
  return `${sort.field},${sort.direction}`;
}

export function getNextSortState(current: SortState | null, field: string): SortState | null {
  if (!current || current.field !== field) {
    return { field, direction: 'asc' };
  }
  if (current.direction === 'asc') {
    return { field, direction: 'desc' };
  }
  return null;
}

export function parseTableSearchParams<TFilters extends FilterValues>(
  searchParams: URLSearchParams,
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
