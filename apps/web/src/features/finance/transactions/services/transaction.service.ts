import type { HttpClient } from '@repo/api-client';
import type {
  CreateTransactionRequest,
  ListTransactionsResponse,
  Transaction,
  TransactionDto,
  UpdateTransactionRequest,
} from '@repo/models';
import {
  normalizeTransaction,
  normalizeTransactionsResponse,
} from '../mappers/transaction.normalizer';
import type { TransactionFilters } from '../types/transaction.filters';
import type { TransactionsPageResult } from '../types/transaction.model';

export async function fetchTransactions(
  client: HttpClient,
  filters: TransactionFilters,
  signal?: AbortSignal,
): Promise<TransactionsPageResult> {
  const response = await client.get<ListTransactionsResponse>('/transactions', {
    signal,
    params: {
      search: filters.search || undefined,
      status: filters.status === 'all' ? undefined : filters.status,
      direction: filters.direction === 'all' ? undefined : filters.direction,
      page: filters.page,
      page_size: filters.pageSize,
      sort_field: filters.sortField,
      sort_direction: filters.sortDirection,
    },
  });

  return normalizeTransactionsResponse(response);
}

export async function createTransaction(
  client: HttpClient,
  request: CreateTransactionRequest,
  idempotencyKey: string,
): Promise<Transaction> {
  const dto = await client.post<TransactionDto, CreateTransactionRequest>(
    '/transactions',
    request,
    { idempotencyKey },
  );
  return normalizeTransaction(dto);
}

export async function updateTransaction(
  client: HttpClient,
  id: string,
  request: UpdateTransactionRequest,
): Promise<Transaction> {
  const dto = await client.patch<TransactionDto, UpdateTransactionRequest>(
    `/transactions/${encodeURIComponent(id)}`,
    request,
  );
  return normalizeTransaction(dto);
}

export async function deleteTransaction(client: HttpClient, id: string): Promise<void> {
  await client.delete(`/transactions/${encodeURIComponent(id)}`);
}
