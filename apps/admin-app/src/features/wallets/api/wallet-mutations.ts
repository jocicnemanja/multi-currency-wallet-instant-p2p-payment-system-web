import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isApiError, useApiClient } from '@repo/sdk';
import type {
  CreateWalletInput,
  UpdateWalletInput,
  WalletExportQuery,
  WalletStatus,
} from '../model/wallet';
import {
  createWallet,
  exportWallets,
  updateWallet,
  updateWalletStatus,
} from './wallet-client';
import { walletKeys } from './wallet-keys';

function invalidateOnStaleConflict(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
  error: unknown,
): Promise<void> | undefined {
  if (isApiError(error) && (error.status === 404 || error.status === 409)) {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: walletKeys.detail(id) }),
      queryClient.invalidateQueries({ queryKey: walletKeys.lists() }),
    ]).then(() => undefined);
  }
  return undefined;
}

export function useCreateWallet() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { input: CreateWalletInput; idempotencyKey: string }) =>
      createWallet(client, variables.input, variables.idempotencyKey),
    onSuccess: (created) => {
      queryClient.setQueryData(walletKeys.detail(created.id), created);
      return queryClient.invalidateQueries({ queryKey: walletKeys.lists() });
    },
  });
}

export function useUpdateWallet() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; input: UpdateWalletInput }) =>
      updateWallet(client, variables.id, variables.input),
    onSuccess: (updated) => {
      queryClient.setQueryData(walletKeys.detail(updated.id), updated);
      return queryClient.invalidateQueries({ queryKey: walletKeys.lists() });
    },
    onError: (error, variables) => invalidateOnStaleConflict(queryClient, variables.id, error),
  });
}

export function useUpdateWalletStatus() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: string; status: WalletStatus; idempotencyKey: string }) =>
      updateWalletStatus(client, variables.id, variables.status, variables.idempotencyKey),
    onSuccess: (updated) => {
      queryClient.setQueryData(walletKeys.detail(updated.id), updated);
      return queryClient.invalidateQueries({ queryKey: walletKeys.lists() });
    },
    onError: (error, variables) => invalidateOnStaleConflict(queryClient, variables.id, error),
  });
}

export function useExportWallets() {
  const client = useApiClient();
  return useMutation({
    mutationFn: (query: WalletExportQuery) => exportWallets(client, query),
  });
}
