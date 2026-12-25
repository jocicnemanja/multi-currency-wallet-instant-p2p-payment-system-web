import type { DtoMapper, TableQueryParams } from '@repo/types';
import {
  AppError,
  assertSupportedCurrency,
  createMoney,
  formatSortParam,
  isSupportedCurrency,
} from '@repo/utils';
import {
  isTransactionCategory,
  isTransactionDirection,
  isTransactionStatus,
} from '../domain/transaction.rules';
import type {
  CreateTransactionDto,
  TransactionDto,
  UpdateTransactionDto,
} from '../types/transaction.dto';
import type {
  CreateTransactionInput,
  Transaction,
  TransactionFilters,
  TransactionListQuery,
  TransactionSortField,
  UpdateTransactionInput,
} from '../types/transaction.types';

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

export const transactionMapper: DtoMapper<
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
      amount: createMoney(dto.amount_minor, assertSupportedCurrency(dto.currency)),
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
  params: TableQueryParams<TransactionFilters, TransactionSortField>,
): TransactionListQuery {
  // URL values are user-editable; drop anything outside the allowed sets.
  const { status, direction, category, currency } = params.filters;
  return {
    page: params.page,
    size: params.size,
    sort: formatSortParam(params.sort),
    search: params.search.trim() || undefined,
    status: isTransactionStatus(status) ? status : undefined,
    direction: isTransactionDirection(direction) ? direction : undefined,
    category: isTransactionCategory(category) ? category : undefined,
    currency: isSupportedCurrency(currency) ? currency : undefined,
  };
}
