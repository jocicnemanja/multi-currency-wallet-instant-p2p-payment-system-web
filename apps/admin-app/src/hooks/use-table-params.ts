import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import {
  DEFAULT_PAGE_SIZES,
  getNextSortState,
  parseTableSearchParams,
  serializeTableSearchParams,
  type TableParamsDefaults,
} from '../domain/table-params';
import type { FilterValues, SortState, TableQueryParams } from '../types/table';

export interface UseTableParamsOptions<TFilters extends FilterValues> {
  defaultPage?: number;
  defaultSize?: number;
  allowedPageSizes?: readonly number[];
  defaultSort?: SortState | null;
  defaultFilters: TFilters;
}

export interface UseTableParamsResult<TFilters extends FilterValues> {
  params: TableQueryParams<TFilters>;
  setPage: (page: number) => void;
  setSize: (size: number) => void;
  toggleSort: (field: string) => void;
  setSort: (sort: SortState | null) => void;
  setSearch: (search: string) => void;
  setFilter: <K extends keyof TFilters>(key: K, value: TFilters[K]) => void;
  resetAll: () => void;
  hasActiveFilters: boolean;
  queryString: string;
}

export function useTableParams<TFilters extends FilterValues>(
  options: UseTableParamsOptions<TFilters>,
): UseTableParamsResult<TFilters> {
  const [searchParams, setSearchParams] = useSearchParams();

  const defaults = useMemo<TableParamsDefaults<TFilters>>(
    () => ({
      page: options.defaultPage ?? 0,
      size: options.defaultSize ?? 10,
      allowedPageSizes: options.allowedPageSizes ?? DEFAULT_PAGE_SIZES,
      sort: options.defaultSort ?? null,
      filters: options.defaultFilters,
    }),
    [
      options.defaultPage,
      options.defaultSize,
      options.allowedPageSizes,
      options.defaultSort,
      options.defaultFilters,
    ],
  );

  const params = useMemo(
    () => parseTableSearchParams(searchParams, defaults),
    [searchParams, defaults],
  );

  const commit = useCallback(
    (updater: (current: TableQueryParams<TFilters>) => TableQueryParams<TFilters>, replace = false) => {
      setSearchParams(
        (prev) => {
          const current = parseTableSearchParams(prev, defaults);
          const nextState = updater(current);
          return serializeTableSearchParams(nextState, defaults);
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

  const setSort = useCallback(
    (sort: SortState | null) => {
      commit((current) => ({ ...current, sort, page: 0 }));
    },
    [commit],
  );

  const toggleSort = useCallback(
    (field: string) => {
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
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const hasActiveFilters = useMemo(() => {
    if (params.search.trim().length > 0) {
      return true;
    }
    return (Object.keys(defaults.filters) as Array<keyof TFilters>).some(
      (key) => params.filters[key] !== defaults.filters[key],
    );
  }, [params.search, params.filters, defaults.filters]);

  const queryString = searchParams.toString();

  return {
    params,
    setPage,
    setSize,
    toggleSort,
    setSort,
    setSearch,
    setFilter,
    resetAll,
    hasActiveFilters,
    queryString,
  };
}
