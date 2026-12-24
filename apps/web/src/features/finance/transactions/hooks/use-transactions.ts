import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import { useApiClient, type HttpClient } from '@repo/api-client';
import { selectAllEntities, type NormalizedCollection } from '@repo/utils';
import { TRANSACTION_QUERY_KEYS } from '../services/transaction-keys';
import { fetchTransactions } from '../services/transaction.service';
import type { TransactionFilters } from '../types/transaction.filters';
import type {
  Transaction,
  TransactionSummary,
  TransactionsPageResult,
} from '../types/transaction.model';
import { calculatePageTotals, type PageTotals } from '../utils/transaction-calculations';

export interface TransactionsView {
  readonly collection: NormalizedCollection<Transaction>;
  readonly transactions: readonly Transaction[];
  readonly totalCount: number;
  readonly summary: TransactionSummary;
  readonly pageTotals: PageTotals;
}

// Module-level so React Query can memoize the selection by reference.
function toTransactionsView(result: TransactionsPageResult): TransactionsView {
  const transactions = selectAllEntities(result.collection);

  return {
    collection: result.collection,
    transactions,
    totalCount: result.totalCount,
    summary: result.summary,
    pageTotals: calculatePageTotals(transactions, result.summary.net.currency),
  };
}

export function transactionsQueryOptions(apiClient: HttpClient, filters: TransactionFilters) {
  return queryOptions({
    queryKey: TRANSACTION_QUERY_KEYS.list(filters),
    queryFn: ({ signal }) => fetchTransactions(apiClient, filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useTransactions(filters: TransactionFilters) {
  const apiClient = useApiClient();

  return useQuery({
    ...transactionsQueryOptions(apiClient, filters),
    select: toTransactionsView,
  });
}
