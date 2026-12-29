import {
  assertIdempotencyKey,
  mapPageResponse,
  type HttpClient,
  type PageResponse,
} from '@repo/sdk';
import type {
  CreateTransactionInput,
  Transaction,
  TransactionExportQuery,
  TransactionListQuery,
  TransactionStatus,
  UpdateTransactionInput,
} from '../model/transaction';
import { transactionAdapter } from './transaction-adapter';
import type {
  CreateTransactionDto,
  TransactionDto,
  UpdateTransactionDto,
  UpdateTransactionStatusDto,
} from './transaction-contracts';

const BASE_PATH = '/v1/transactions';

function itemPath(id: string): string {
  return `${BASE_PATH}/${encodeURIComponent(id)}`;
}

export async function listTransactions(
  client: HttpClient,
  query: TransactionListQuery,
  signal?: AbortSignal,
): Promise<PageResponse<Transaction>> {
  const page = await client.get<PageResponse<TransactionDto>>(BASE_PATH, {
    signal,
    params: { ...query },
  });
  return mapPageResponse(page, transactionAdapter.fromDto);
}

export async function exportTransactions(
  client: HttpClient,
  query: TransactionExportQuery,
  signal?: AbortSignal,
): Promise<readonly Transaction[]> {
  const dtos = await client.get<readonly TransactionDto[]>(`${BASE_PATH}/export`, {
    signal,
    params: { ...query },
  });
  return dtos.map(transactionAdapter.fromDto);
}

export async function getTransaction(
  client: HttpClient,
  id: string,
  signal?: AbortSignal,
): Promise<Transaction> {
  const dto = await client.get<TransactionDto>(itemPath(id), { signal });
  return transactionAdapter.fromDto(dto);
}

export async function createTransaction(
  client: HttpClient,
  input: CreateTransactionInput,
  idempotencyKey: string,
): Promise<Transaction> {
  const validKey = assertIdempotencyKey(idempotencyKey, 'transactions.create');
  const dto = await client.post<TransactionDto, CreateTransactionDto>(
    BASE_PATH,
    transactionAdapter.toCreateDto(input),
    { idempotencyKey: validKey },
  );
  return transactionAdapter.fromDto(dto);
}

export async function updateTransaction(
  client: HttpClient,
  id: string,
  input: UpdateTransactionInput,
): Promise<Transaction> {
  const dto = await client.patch<TransactionDto, UpdateTransactionDto>(
    itemPath(id),
    transactionAdapter.toUpdateDto(input),
  );
  return transactionAdapter.fromDto(dto);
}

export async function updateTransactionStatus(
  client: HttpClient,
  id: string,
  status: TransactionStatus,
): Promise<Transaction> {
  const dto = await client.patch<TransactionDto, UpdateTransactionStatusDto>(
    `${itemPath(id)}/status`,
    { status },
  );
  return transactionAdapter.fromDto(dto);
}

export async function deleteTransaction(client: HttpClient, id: string): Promise<void> {
  await client.delete(itemPath(id));
}
