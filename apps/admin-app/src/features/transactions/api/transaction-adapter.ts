import { createMoney, isSupportedCurrency, type CurrencyCode } from '@repo/money';
import { AppError } from '@repo/platform';
import { formatSortParam, type DtoMapper } from '@repo/sdk';
import type { TableQueryParams } from '@repo/ui';
import type {
  CreateTransactionInput,
  Transaction,
  TransactionExportQuery,
  TransactionFilterCriteria,
  TransactionListQuery,
  TransactionSortField,
  UpdateTransactionInput,
} from '../model/transaction';
import {
  isTransactionCategory,
  isTransactionDirection,
  isTransactionSortField,
  isTransactionStatus,
} from '../model/transaction-policy';
import type {
  CreateTransactionDto,
  TransactionDto,
  UpdateTransactionDto,
} from './transaction-contracts';

function parseEnum<T extends string>(
  value: string,
  guard: (candidate: string) => candidate is T,
  field: string,
): T {
  if (guard(value)) {
    return value;
  }
  throw new AppError(`Invalid ${field} received from API: "${value}"`, {
    code: 'VALIDATION_ERROR',
    context: { field, value },
  });
}

function parseCurrency(value: string): CurrencyCode {
  if (isSupportedCurrency(value)) {
    return value;
  }
  throw new AppError(`Unsupported currency code received from API: "${value}"`, {
    code: 'VALIDATION_ERROR',
    context: { field: 'currency', value },
  });
}

export const transactionAdapter: DtoMapper<
  TransactionDto,
  Transaction,
  CreateTransactionInput,
  CreateTransactionDto,
  UpdateTransactionInput,
  UpdateTransactionDto
> = {
  fromDto(dto) {
    return {
      id: dto.id,
      referenceCode: dto.reference_code,
      description: dto.description,
      counterpartyName: dto.counterparty_name,
      amount: createMoney(dto.amount_minor, parseCurrency(dto.currency)),
      status: parseEnum(dto.status, isTransactionStatus, 'status'),
      direction: parseEnum(dto.direction, isTransactionDirection, 'direction'),
      category: parseEnum(dto.category, isTransactionCategory, 'category'),
      occurredAt: dto.occurred_at,
      createdAt: dto.created_at,
    };
  },

  toCreateDto(input) {
    return {
      description: input.description,
      counterparty_name: input.counterpartyName,
      amount_minor: input.amount.amountMinor,
      currency: input.amount.currency,
      direction: input.direction,
      category: input.category,
      occurred_at: input.occurredAt,
    };
  },

  toUpdateDto(input) {
    const dto: { -readonly [K in keyof UpdateTransactionDto]: UpdateTransactionDto[K] } = {};
    if (input.description !== undefined) dto.description = input.description;
    if (input.counterpartyName !== undefined) dto.counterparty_name = input.counterpartyName;
    if (input.amount !== undefined) {
      dto.amount_minor = input.amount.amountMinor;
      dto.currency = input.amount.currency;
    }
    if (input.direction !== undefined) dto.direction = input.direction;
    if (input.category !== undefined) dto.category = input.category;
    if (input.occurredAt !== undefined) dto.occurred_at = input.occurredAt;
    return dto;
  },
};

export function toTransactionListQuery(
  params: TableQueryParams<TransactionFilterCriteria, TransactionSortField>,
): TransactionListQuery {
  // URL values are user-editable; drop anything outside the allowed sets.
  const { status, direction, category, currency } = params.filters;
  const validSort = params.sort && isTransactionSortField(params.sort.field) ? params.sort : null;
  return {
    page: params.page,
    size: params.size,
    sort: formatSortParam(validSort),
    search: params.search.trim() || undefined,
    status: isTransactionStatus(status) ? status : undefined,
    direction: isTransactionDirection(direction) ? direction : undefined,
    category: isTransactionCategory(category) ? category : undefined,
    currency: isSupportedCurrency(currency) ? currency : undefined,
  };
}

export function toTransactionExportQuery(
  params: TableQueryParams<TransactionFilterCriteria, TransactionSortField>,
): TransactionExportQuery {
  const { page: _page, size: _size, ...exportQuery } = toTransactionListQuery(params);
  return exportQuery;
}
