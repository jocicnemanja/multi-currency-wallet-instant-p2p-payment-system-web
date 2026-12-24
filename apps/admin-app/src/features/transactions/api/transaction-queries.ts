import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { formatSortParam } from '@repo/ui';
import type { TableQueryParams } from '../../../types/table';
import type { TransactionFilters, TransactionListQuery } from '../types/transaction';
import { advanceTransactionStatus, fetchTransactionsPage } from './transaction-api';

export const transactionQueryKeys = {
  all: ['transactions'] as const,
  lists: () => [...transactionQueryKeys.all, 'list'] as const,
  list: (query: TransactionListQuery) => [...transactionQueryKeys.lists(), query] as const,
};

export function toTransactionListQuery(
  params: TableQueryParams<TransactionFilters>,
): TransactionListQuery {
  return {
    page: params.page,
    size: params.size,
    sort: formatSortParam(params.sort),
    search: params.search.trim() || undefined,
    status: params.filters.status || undefined,
    direction: params.filters.direction || undefined,
    category: params.filters.category || undefined,
    currency: params.filters.currency || undefined,
  };
}

export function transactionsListQueryOptions(query: TransactionListQuery) {
  return queryOptions({
    queryKey: transactionQueryKeys.list(query),
    queryFn: ({ signal }) => fetchTransactionsPage(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useTransactionsQuery(params: TableQueryParams<TransactionFilters>) {
  const query = toTransactionListQuery(params);

  return useQuery(transactionsListQueryOptions(query));
}

export function useAdvanceTransactionStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (transactionId: string) => advanceTransactionStatus(transactionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: transactionQueryKeys.lists() });
    },
  });
}
