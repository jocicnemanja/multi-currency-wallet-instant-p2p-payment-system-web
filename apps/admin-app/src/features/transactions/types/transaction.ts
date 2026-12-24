import type { PageRequest } from '@repo/api-client';
import type {
  Transaction,
  TransactionCategory,
  TransactionDirection,
  TransactionStatus,
} from '@repo/models';
import type { CurrencyCode } from '@repo/utils';
import type { FilterValues } from '../../../types/table';

export type { Transaction, TransactionCategory, TransactionDirection, TransactionStatus };

export interface TransactionFilters extends FilterValues {
  status: TransactionStatus | '';
  direction: TransactionDirection | '';
  category: TransactionCategory | '';
  currency: CurrencyCode | '';
}

export interface TransactionListQuery extends PageRequest {
  search?: string;
  status?: TransactionStatus | '';
  direction?: TransactionDirection | '';
  category?: TransactionCategory | '';
  currency?: CurrencyCode | '';
}

export type TransactionSortField =
  | 'referenceCode'
  | 'counterpartyName'
  | 'category'
  | 'amountMinor'
  | 'status'
  | 'occurredAt';
