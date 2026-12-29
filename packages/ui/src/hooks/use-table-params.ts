import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import {
  DEFAULT_PAGE_SIZES,
  clearManagedTableSearchParams,
  getNextSortState,
  parseTableSearchParams,
  serializeTableSearchParams,
  type AllowedFilterValues,
  type FilterValues,
  type SortState,
  type TableParamsDefaults,
  type TableQueryParams,
} from './table-params';

export interface UseTableParamsOptions<
  TFilters extends FilterValues,
  TSortKey extends string = string,
> {
  readonly defaultPage?: number;
  readonly defaultSize?: number;
  readonly allowedPageSizes?: readonly number[];
  readonly defaultSort?: SortState<TSortKey> | null;
  readonly allowedSortFields?: readonly TSortKey[];
  readonly defaultFilters: TFilters;
  readonly allowedFilterValues?: AllowedFilterValues<TFilters>;
}

export interface UseTableParamsResult<
  TFilters extends FilterValues,
  TSortKey extends string = string,
> {
  readonly params: TableQueryParams<TFilters, TSortKey>;
  readonly setPage: (page: number) => void;
  readonly setSize: (size: number) => void;
  readonly toggleSort: (field: TSortKey) => void;
  readonly setSearch: (search: string) => void;
  readonly setFilter: <K extends keyof TFilters>(key: K, value: TFilters[K]) => void;
  readonly resetAll: () => void;
  readonly hasActiveFilters: boolean;
}

export function useTableParams<TFilters extends FilterValues, TSortKey extends string = string>(
  options: UseTableParamsOptions<TFilters, TSortKey>,
): UseTableParamsResult<TFilters, TSortKey> {
  const [searchParams, setSearchParams] = useSearchParams();

  const defaults = useMemo<TableParamsDefaults<TFilters, TSortKey>>(
    () => ({
      page: options.defaultPage ?? 0,
      size: options.defaultSize ?? 10,
      allowedPageSizes: options.allowedPageSizes ?? DEFAULT_PAGE_SIZES,
      sort: options.defaultSort ?? null,
      allowedSortFields: options.allowedSortFields,
      filters: options.defaultFilters,
      allowedFilterValues: options.allowedFilterValues,
    }),
    [
      options.defaultPage,
      options.defaultSize,
      options.allowedPageSizes,
      options.defaultSort,
      options.allowedSortFields,
      options.defaultFilters,
      options.allowedFilterValues,
    ],
  );

  const params = useMemo(
    () => parseTableSearchParams(searchParams, defaults),
    [searchParams, defaults],
  );

  const commit = useCallback(
    (
      updater: (
        current: TableQueryParams<TFilters, TSortKey>,
      ) => TableQueryParams<TFilters, TSortKey>,
      replace = false,
    ) => {
      setSearchParams(
        (prev) => {
          const current = parseTableSearchParams(prev, defaults);
          const nextState = updater(current);
          return serializeTableSearchParams(nextState, defaults, prev);
        },
        { replace },
      );
    },
    [defaults, setSearchParams],
  );

  const setPage = useCallback(
    (page: number) => {
      commit((current) => ({ ...current, page: Math.max(0, page) }));
    },
    [commit],
  );

  const setSize = useCallback(
    (size: number) => {
      commit((current) => ({ ...current, size, page: 0 }));
    },
    [commit],
  );

  const toggleSort = useCallback(
    (field: TSortKey) => {
      commit((current) => ({
        ...current,
        sort: getNextSortState(current.sort, field),
        page: 0,
      }));
    },
    [commit],
  );

  const setSearch = useCallback(
    (search: string) => {
      commit((current) => ({ ...current, search, page: 0 }), true);
    },
    [commit],
  );

  const setFilter = useCallback(
    <K extends keyof TFilters>(key: K, value: TFilters[K]) => {
      commit((current) => ({
        ...current,
        page: 0,
        filters: { ...current.filters, [key]: value },
      }));
    },
    [commit],
  );

  const resetAll = useCallback(() => {
    setSearchParams((prev) => clearManagedTableSearchParams(prev, defaults), { replace: true });
  }, [defaults, setSearchParams]);

  const hasActiveFilters = useMemo(() => {
    if (params.search.trim().length > 0) {
      return true;
    }
    return (Object.keys(defaults.filters) as Array<keyof TFilters>).some(
      (key) => params.filters[key] !== defaults.filters[key],
    );
  }, [params.search, params.filters, defaults.filters]);

  return {
    params,
    setPage,
    setSize,
    toggleSort,
    setSearch,
    setFilter,
    resetAll,
    hasActiveFilters,
  };
}
