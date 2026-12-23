import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { buildSearchParams, parsePositiveIntParam } from '@repo/utils';
import type { SortDirection } from '@repo/ui';
import {
  DEFAULT_TRANSACTION_FILTERS,
  DEFAULT_TRANSACTION_PAGE_SIZE,
  type TransactionFilters,
  type TransactionSortField,
} from '../types/transaction.filters';
import type { TransactionDirection, TransactionStatus } from '../types/transaction.model';

const VALID_STATUSES: ReadonlySet<string> = new Set([
  'all',
  'pending',
  'posted',
  'failed',
  'reversed',
]);
const VALID_DIRECTIONS: ReadonlySet<string> = new Set(['all', 'debit', 'credit']);
const VALID_SORT_FIELDS: ReadonlySet<string> = new Set([
  'occurredAt',
  'amountMinor',
  'description',
  'status',
]);

export interface UseTransactionFiltersResult {
  readonly filters: TransactionFilters;
  readonly hasActiveFilters: boolean;
  setSearch(search: string): void;
  setStatus(status: TransactionStatus | 'all'): void;
  setDirection(direction: TransactionDirection | 'all'): void;
  setPage(page: number): void;
  setSort(field: TransactionSortField, direction: SortDirection): void;
  resetFilters(): void;
}

export function useTransactionFilters(): UseTransactionFiltersResult {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<TransactionFilters>(() => {
    const rawStatus = searchParams.get('status') ?? 'all';
    const rawDirection = searchParams.get('direction') ?? 'all';
    const rawSortField = searchParams.get('sortField') ?? DEFAULT_TRANSACTION_FILTERS.sortField;
    const rawSortDirection = searchParams.get('sortDir');

    return {
      search: searchParams.get('search') ?? '',
      status: (VALID_STATUSES.has(rawStatus) ? rawStatus : 'all') as TransactionStatus | 'all',
      direction: (VALID_DIRECTIONS.has(rawDirection) ? rawDirection : 'all') as
        | TransactionDirection
        | 'all',
      page: parsePositiveIntParam(searchParams.get('page'), 1),
      pageSize: parsePositiveIntParam(
        searchParams.get('pageSize'),
        DEFAULT_TRANSACTION_PAGE_SIZE,
      ),
      sortField: (VALID_SORT_FIELDS.has(rawSortField)
        ? rawSortField
        : DEFAULT_TRANSACTION_FILTERS.sortField) as TransactionSortField,
      sortDirection: rawSortDirection === 'asc' ? 'asc' : 'desc',
    };
  }, [searchParams]);

  const updateParams = useCallback(
    (next: Partial<TransactionFilters>) => {
      const merged: TransactionFilters = { ...filters, ...next };
      setSearchParams(
        buildSearchParams({
          search: merged.search || undefined,
          status: merged.status === 'all' ? undefined : merged.status,
          direction: merged.direction === 'all' ? undefined : merged.direction,
          page: merged.page === 1 ? undefined : merged.page,
          pageSize:
            merged.pageSize === DEFAULT_TRANSACTION_PAGE_SIZE ? undefined : merged.pageSize,
          sortField:
            merged.sortField === DEFAULT_TRANSACTION_FILTERS.sortField
              ? undefined
              : merged.sortField,
          sortDir:
            merged.sortDirection === DEFAULT_TRANSACTION_FILTERS.sortDirection
              ? undefined
              : merged.sortDirection,
        }),
        { replace: true },
      );
    },
    [filters, setSearchParams],
  );

  // Auto-reset page = 1 on filter changes
  const setSearch = useCallback(
    (search: string) => updateParams({ search, page: 1 }),
    [updateParams],
  );
  const setStatus = useCallback(
    (status: TransactionStatus | 'all') => updateParams({ status, page: 1 }),
    [updateParams],
  );
  const setDirection = useCallback(
    (direction: TransactionDirection | 'all') => updateParams({ direction, page: 1 }),
    [updateParams],
  );
  const setPage = useCallback((page: number) => updateParams({ page }), [updateParams]);
  const setSort = useCallback(
    (sortField: TransactionSortField, sortDirection: SortDirection) =>
      updateParams({ sortField, sortDirection, page: 1 }),
    [updateParams],
  );
  const resetFilters = useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  const hasActiveFilters =
    filters.search !== '' || filters.status !== 'all' || filters.direction !== 'all';

  return {
    filters,
    hasActiveFilters,
    setSearch,
    setStatus,
    setDirection,
    setPage,
    setSort,
    resetFilters,
  };
}
