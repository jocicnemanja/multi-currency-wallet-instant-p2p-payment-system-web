import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useApiClient } from '@repo/sdk';
import type { Wallet, WalletListQuery } from '../model/wallet';
import { getWallet, listWallets } from './wallet-client';
import { walletKeys } from './wallet-keys';

export function useWalletList(query: WalletListQuery) {
  const client = useApiClient();
  return useQuery({
    queryKey: walletKeys.list(query),
    queryFn: ({ signal }) => listWallets(client, query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useWalletDetail(id: string | null, placeholder?: Wallet) {
  const client = useApiClient();
  return useQuery({
    queryKey: walletKeys.detail(id ?? ''),
    queryFn: ({ signal }) => getWallet(client, id ?? '', signal),
    enabled: Boolean(id),
    placeholderData: placeholder,
  });
}
