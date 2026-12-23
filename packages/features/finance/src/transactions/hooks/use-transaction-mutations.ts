import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '@repo/api-client';
import { removeEntity, upsertEntity } from '@repo/utils';
import { TRANSACTION_QUERY_KEYS } from '../services/transaction-keys';
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from '../services/transaction.service';
import type {
  CreateTransactionRequest,
  UpdateTransactionRequest,
} from '../types/transaction.dto';
import type { TransactionsPageResult } from '../types/transaction.model';

export function useCreateTransactionMutation() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      readonly request: CreateTransactionRequest;
      readonly idempotencyKey: string;
    }) => createTransaction(apiClient, payload.request, payload.idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TRANSACTION_QUERY_KEYS.lists() });
    },
  });
}

export function useUpdateTransactionMutation() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { readonly id: string; readonly request: UpdateTransactionRequest }) =>
      updateTransaction(apiClient, payload.id, payload.request),
    onSuccess: (updated) => {
      queryClient.setQueriesData<TransactionsPageResult>(
        { queryKey: TRANSACTION_QUERY_KEYS.lists() },
        (current) =>
          current
            ? {
                ...current,
                collection: upsertEntity(current.collection, updated),
              }
            : current,
      );
      void queryClient.invalidateQueries({ queryKey: TRANSACTION_QUERY_KEYS.lists() });
    },
  });
}

export function useDeleteTransactionMutation() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteTransaction(apiClient, id),
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: TRANSACTION_QUERY_KEYS.lists() });
      const previousQueries = queryClient.getQueriesData<TransactionsPageResult>({
        queryKey: TRANSACTION_QUERY_KEYS.lists(),
      });

      queryClient.setQueriesData<TransactionsPageResult>(
        { queryKey: TRANSACTION_QUERY_KEYS.lists() },
        (current) =>
          current
            ? {
                ...current,
                collection: removeEntity(current.collection, deletedId),
                totalCount: Math.max(0, current.totalCount - 1),
              }
            : current,
      );

      return { previousQueries };
    },
    onError: (_error, _deletedId, context) => {
      if (!context) {
        return;
      }
      for (const [queryKey, data] of context.previousQueries) {
        queryClient.setQueryData(queryKey, data);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: TRANSACTION_QUERY_KEYS.lists() });
    },
  });
}
