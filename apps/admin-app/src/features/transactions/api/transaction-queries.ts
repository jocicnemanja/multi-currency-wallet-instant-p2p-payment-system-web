import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useApiClient } from '@repo/api-client';
import type { Transaction, TransactionListQuery } from '../model/transaction';
import { getTransaction, listTransactions } from './transaction-client';
import { transactionKeys } from './transaction-keys';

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
