import type { TransactionFilters } from '../types/transaction.filters';

export const TRANSACTION_QUERY_KEYS = {
  all: ['transactions'] as const,
  lists: () => [...TRANSACTION_QUERY_KEYS.all, 'list'] as const,
  list: (filters: TransactionFilters) => [...TRANSACTION_QUERY_KEYS.lists(), filters] as const,
  details: () => [...TRANSACTION_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...TRANSACTION_QUERY_KEYS.details(), id] as const,
} as const;
