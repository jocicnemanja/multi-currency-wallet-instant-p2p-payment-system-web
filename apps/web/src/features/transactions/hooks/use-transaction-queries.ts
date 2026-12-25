import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useApiClient } from '@repo/api-client';
import { getTransaction, listTransactions } from '../api/transaction.api';
import { transactionKeys } from '../api/transaction.keys';
import type { Transaction, TransactionListQuery } from '../types/transaction.types';

export function useTransactionList(query: TransactionListQuery) {
  const client = useApiClient();
  return useQuery({
    queryKey: transactionKeys.list(query),
    queryFn: ({ signal }) => listTransactions(client, query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useTransactionDetail(id: string | null, placeholder?: Transaction) {
  const client = useApiClient();
  return useQuery({
    queryKey: transactionKeys.detail(id ?? ''),
    queryFn: ({ signal }) => getTransaction(client, id ?? '', signal),
    enabled: id !== null,
    placeholderData: placeholder,
  });
}
