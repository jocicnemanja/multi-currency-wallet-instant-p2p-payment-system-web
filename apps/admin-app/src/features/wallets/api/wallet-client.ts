import {
  assertIdempotencyKey,
  mapPageResponse,
  type HttpClient,
  type PageResponse,
} from '@repo/sdk';
import type {
  CreateWalletInput,
  UpdateWalletInput,
  Wallet,
  WalletExportQuery,
  WalletListQuery,
  WalletStatus,
} from '../model/wallet';
import { walletAdapter } from './wallet-adapter';
import type {
  CreateWalletDto,
  UpdateWalletDto,
  UpdateWalletStatusDto,
  WalletDto,
} from './wallet-contracts';

const BASE_PATH = '/v1/wallets';

function itemPath(id: string): string {
  return `${BASE_PATH}/${encodeURIComponent(id)}`;
}

function toWalletWireParams(query: WalletListQuery | WalletExportQuery) {
  const { accountType, ...rest } = query;
  return {
    ...rest,
    account_type: accountType,
  };
}

export async function listWallets(
  client: HttpClient,
  query: WalletListQuery,
  signal?: AbortSignal,
): Promise<PageResponse<Wallet>> {
  const page = await client.get<PageResponse<WalletDto>>(BASE_PATH, {
    signal,
    params: toWalletWireParams(query),
  });
  return mapPageResponse(page, walletAdapter.fromDto);
}

export async function exportWallets(
  client: HttpClient,
  query: WalletExportQuery,
  signal?: AbortSignal,
): Promise<readonly Wallet[]> {
  const dtos = await client.get<readonly WalletDto[]>(`${BASE_PATH}/export`, {
    signal,
    params: toWalletWireParams(query),
  });
  return dtos.map(walletAdapter.fromDto);
}

export async function getWallet(
  client: HttpClient,
  id: string,
  signal?: AbortSignal,
): Promise<Wallet> {
  const dto = await client.get<WalletDto>(itemPath(id), { signal });
  return walletAdapter.fromDto(dto);
}

export async function createWallet(
  client: HttpClient,
  input: CreateWalletInput,
  idempotencyKey: string,
): Promise<Wallet> {
  const validKey = assertIdempotencyKey(idempotencyKey, 'wallets.create');
  const dto = await client.post<WalletDto, CreateWalletDto>(
    BASE_PATH,
    walletAdapter.toCreateDto(input),
    { idempotencyKey: validKey },
  );
  return walletAdapter.fromDto(dto);
}

export async function updateWallet(
  client: HttpClient,
  id: string,
  input: UpdateWalletInput,
): Promise<Wallet> {
  const dto = await client.patch<WalletDto, UpdateWalletDto>(
    itemPath(id),
    walletAdapter.toUpdateDto(input),
  );
  return walletAdapter.fromDto(dto);
}

export async function updateWalletStatus(
  client: HttpClient,
  id: string,
  status: WalletStatus,
  idempotencyKey: string,
): Promise<Wallet> {
  const validKey = assertIdempotencyKey(idempotencyKey, 'wallets.updateStatus');
  const dto = await client.patch<WalletDto, UpdateWalletStatusDto>(
    `${itemPath(id)}/status`,
    { status },
    { idempotencyKey: validKey },
  );
  return walletAdapter.fromDto(dto);
}
