import type { HttpClient } from '@repo/api-client';
import type { PageResponse } from '@repo/types';
import { mapPageResponse } from '@repo/utils';
import { transactionMapper } from '../mappers/transaction.mapper';
import type {
  CreateTransactionDto,
  TransactionDto,
  UpdateTransactionDto,
  UpdateTransactionStatusDto,
} from '../types/transaction.dto';
import type {
  CreateTransactionInput,
  Transaction,
  TransactionListQuery,
  TransactionStatus,
  UpdateTransactionInput,
} from '../types/transaction.types';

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
  return mapPageResponse(page, transactionMapper.fromDto);
}

export async function getTransaction(
  client: HttpClient,
  id: string,
  signal?: AbortSignal,
): Promise<Transaction> {
  const dto = await client.get<TransactionDto>(itemPath(id), { signal });
  return transactionMapper.fromDto(dto);
}

export async function createTransaction(
  client: HttpClient,
  input: CreateTransactionInput,
  idempotencyKey: string,
): Promise<Transaction> {
  const dto = await client.post<TransactionDto, CreateTransactionDto>(
    BASE_PATH,
    transactionMapper.toCreateDto(input),
    { idempotencyKey },
  );
  return transactionMapper.fromDto(dto);
}

export async function updateTransaction(
  client: HttpClient,
  id: string,
  input: UpdateTransactionInput,
): Promise<Transaction> {
  const dto = await client.patch<TransactionDto, UpdateTransactionDto>(
    itemPath(id),
    transactionMapper.toUpdateDto(input),
  );
  return transactionMapper.fromDto(dto);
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
  return transactionMapper.fromDto(dto);
}

export async function deleteTransaction(client: HttpClient, id: string): Promise<void> {
  await client.delete(itemPath(id));
}
