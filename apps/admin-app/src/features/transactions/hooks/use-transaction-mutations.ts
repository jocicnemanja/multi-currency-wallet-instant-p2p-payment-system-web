import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '@repo/api-client';
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
  updateTransactionStatus,
} from '../api/transaction.api';
import { transactionKeys } from '../api/transaction.keys';
import type {
  CreateTransactionInput,
  TransactionStatus,
  UpdateTransactionInput,
} from '../types/transaction.types';

export function useCreateTransaction() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { input: CreateTransactionInput; idempotencyKey: string }) =>
      createTransaction(client, variables.input, variables.idempotencyKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKeys.lists() }),
  });
}

export function useUpdateTransaction() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; input: UpdateTransactionInput }) =>
      updateTransaction(client, variables.id, variables.input),
    onSuccess: (updated) => {
      queryClient.setQueryData(transactionKeys.detail(updated.id), updated);
      return queryClient.invalidateQueries({ queryKey: transactionKeys.lists() });
    },
  });
}

export function useUpdateTransactionStatus() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; status: TransactionStatus }) =>
      updateTransactionStatus(client, variables.id, variables.status),
    onSuccess: (updated) => {
      queryClient.setQueryData(transactionKeys.detail(updated.id), updated);
      return queryClient.invalidateQueries({ queryKey: transactionKeys.lists() });
    },
  });
}

export function useDeleteTransaction() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTransaction(client, id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: transactionKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: transactionKeys.lists() });
    },
  });
}
