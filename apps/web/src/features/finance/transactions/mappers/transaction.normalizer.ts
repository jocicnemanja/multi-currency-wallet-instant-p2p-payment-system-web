import {
  FinanceError,
  mapTransactionDto,
  mapTransactionSummaryDto,
  type CreateTransactionRequest,
  type ListTransactionsResponse,
  type Transaction,
  type TransactionDto,
  type UpdateTransactionRequest,
} from '@repo/models';
import {
  formatMinorToMajorString,
  normalizeCollection,
  parseMajorToMinor,
} from '@repo/utils';
import type { TransactionFormValues } from '../schemas/transaction-form.schema';
import type { TransactionsPageResult } from '../types/transaction.model';

export { FinanceError };

export function normalizeTransaction(dto: TransactionDto): Transaction {
  return mapTransactionDto(dto);
}

export function normalizeTransactionsResponse(
  response: ListTransactionsResponse,
): TransactionsPageResult {
  const items = response.items.map(mapTransactionDto);

  return {
    collection: normalizeCollection(items),
    totalCount: response.total_count,
    page: response.page,
    pageSize: response.page_size,
    summary: mapTransactionSummaryDto(response.summary),
  };
}

export function toCreateTransactionRequest(values: TransactionFormValues): CreateTransactionRequest {
  const money = parseMajorToMinor(values.amount, values.currency);
  return {
    description: values.description.trim(),
    counterparty_name: values.counterpartyName?.trim() || null,
    amount_minor: money.amountMinor,
    currency: money.currency,
    direction: values.direction,
    category: values.category.trim(),
    occurred_at: values.occurredAt,
  };
}

export function toUpdateTransactionRequest(values: TransactionFormValues): UpdateTransactionRequest {
  return toCreateTransactionRequest(values);
}

export function toTransactionFormValues(transaction: Transaction): TransactionFormValues {
  return {
    description: transaction.description,
    counterpartyName: transaction.counterpartyName ?? '',
    amount: formatMinorToMajorString(transaction.amount),
    currency: transaction.amount.currency,
    direction: transaction.direction,
    category: transaction.category,
    occurredAt: transaction.occurredAt,
  };
}
