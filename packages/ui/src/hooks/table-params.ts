export type SortDirection = 'asc' | 'desc';

export interface SortState<TSortKey extends string = string> {
  readonly field: TSortKey;
  readonly direction: SortDirection;
}

export type FilterValues = Readonly<Record<string, string>>;

export type AllowedFilterValues<TFilters extends FilterValues> = Partial<{
  readonly [K in keyof TFilters]: readonly TFilters[K][];
}>;

export interface TableQueryParams<
  TFilters extends FilterValues = FilterValues,
  TSortKey extends string = string,
> {
  readonly page: number;
  readonly size: number;
  readonly sort: SortState<TSortKey> | null;
  readonly search: string;
  readonly filters: TFilters;
}

export interface TableParamsDefaults<
  TFilters extends FilterValues,
  TSortKey extends string = string,
> {
  readonly page: number;
  readonly size: number;
  readonly allowedPageSizes: readonly number[];
  readonly sort: SortState<TSortKey> | null;
  readonly allowedSortFields?: readonly TSortKey[];
  readonly filters: TFilters;
  readonly allowedFilterValues?: AllowedFilterValues<TFilters>;
}

export const DEFAULT_PAGE_SIZES = [5, 10, 20, 50] as const;

const NON_NEGATIVE_INT_PATTERN = /^\d+$/;

export function parseSortParam<TSortKey extends string = string>(
  raw: string | null,
): SortState<TSortKey> | null {
  if (!raw) {
    return null;
  }
  const [field, dir] = raw.split(',');
  const trimmedField = field?.trim();
  if (!trimmedField) {
    return null;
  }
  const direction: SortDirection = dir === 'desc' ? 'desc' : 'asc';
  return { field: trimmedField as TSortKey, direction };
}

export function formatSortParam(sort: SortState | null): string | undefined {
  if (!sort) {
    return undefined;
  }
  return `${sort.field},${sort.direction}`;
}

export function getNextSortState<TSortKey extends string = string>(
  current: SortState<TSortKey> | null,
  field: TSortKey,
): SortState<TSortKey> | null {
  if (!current || current.field !== field) {
    return { field, direction: 'asc' };
  }
  if (current.direction === 'asc') {
    return { field, direction: 'desc' };
  }
  return null;
}

export function parseTableSearchParams<
  TFilters extends FilterValues,
  TSortKey extends string = string,
>(
  searchParams: Readonly<Pick<URLSearchParams, 'get'>>,
  defaults: TableParamsDefaults<TFilters, TSortKey>,
): TableQueryParams<TFilters, TSortKey> {
  const rawPage = searchParams.get('page');
  const parsedPage =
    rawPage !== null && NON_NEGATIVE_INT_PATTERN.test(rawPage)
      ? Number.parseInt(rawPage, 10)
      : defaults.page;
  const page = Number.isSafeInteger(parsedPage) && parsedPage >= 0 ? parsedPage : defaults.page;

  const rawSize = searchParams.get('size');
  const parsedSize =
    rawSize !== null && NON_NEGATIVE_INT_PATTERN.test(rawSize)
      ? Number.parseInt(rawSize, 10)
      : defaults.size;
  const size = defaults.allowedPageSizes.includes(parsedSize) ? parsedSize : defaults.size;

  const rawSort = searchParams.get('sort');
  let sort: SortState<TSortKey> | null;
  if (rawSort === null) {
    sort = defaults.sort;
  } else if (rawSort === '') {
    sort = null;
  } else {
    const parsedSort = parseSortParam<TSortKey>(rawSort);
    if (!parsedSort) {
      sort = defaults.sort;
    } else if (
      defaults.allowedSortFields &&
      !defaults.allowedSortFields.includes(parsedSort.field)
    ) {
      sort = defaults.sort;
    } else {
      sort = parsedSort;
    }
  }

  const search = searchParams.get('search') ?? '';

  const filters: Record<string, string> = { ...defaults.filters };
  for (const key of Object.keys(defaults.filters) as Array<keyof TFilters & string>) {
    const rawValue = searchParams.get(key);
    if (rawValue !== null) {
      const allowed = defaults.allowedFilterValues?.[key] as readonly string[] | undefined;
      if (!allowed || rawValue === defaults.filters[key] || allowed.includes(rawValue)) {
        filters[key] = rawValue;
      }
    }
  }

  return { page, size, sort, search, filters: filters as TFilters };
}

export function clearManagedTableSearchParams<
  TFilters extends FilterValues,
  TSortKey extends string = string,
>(
  baseSearchParams: URLSearchParams,
  defaults: Pick<TableParamsDefaults<TFilters, TSortKey>, 'filters'>,
): URLSearchParams {
  const next = new URLSearchParams(baseSearchParams);
  next.delete('page');
  next.delete('size');
  next.delete('sort');
  next.delete('search');
  for (const key of Object.keys(defaults.filters)) {
    next.delete(key);
  }
  return next;
}

export function serializeTableSearchParams<
  TFilters extends FilterValues,
  TSortKey extends string = string,
>(
  params: TableQueryParams<TFilters, TSortKey>,
  defaults: TableParamsDefaults<TFilters, TSortKey>,
  baseSearchParams?: URLSearchParams,
): URLSearchParams {
  const next = baseSearchParams
    ? clearManagedTableSearchParams(baseSearchParams, defaults)
    : new URLSearchParams();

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
