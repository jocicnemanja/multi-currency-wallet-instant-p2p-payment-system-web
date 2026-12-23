import type { SortDirection } from '@repo/ui';
import type { TransactionDirection, TransactionStatus } from './transaction.model';

export type TransactionSortField = 'occurredAt' | 'amountMinor' | 'description' | 'status';

export interface TransactionFilters {
  readonly search: string;
  readonly status: TransactionStatus | 'all';
  readonly direction: TransactionDirection | 'all';
  readonly page: number;
  readonly pageSize: number;
  readonly sortField: TransactionSortField;
  readonly sortDirection: SortDirection;
}

export const DEFAULT_TRANSACTION_PAGE_SIZE = 25;

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  search: '',
  status: 'all',
  direction: 'all',
  page: 1,
  pageSize: DEFAULT_TRANSACTION_PAGE_SIZE,
  sortField: 'occurredAt',
  sortDirection: 'desc',
};
