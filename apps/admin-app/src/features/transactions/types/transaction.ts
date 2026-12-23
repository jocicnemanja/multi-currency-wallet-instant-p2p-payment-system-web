import type { CurrencyCode, Money } from '../../../domain/money';
import type { SpringPageRequest } from '../../../types/spring-page';
import type { FilterValues } from '../../../types/table';

export type TransactionStatus = 'PENDING' | 'POSTED' | 'FAILED' | 'REVERSED';
export type TransactionDirection = 'CREDIT' | 'DEBIT';

export type TransactionCategory =
  | 'PAYROLL'
  | 'SUBSCRIPTION'
  | 'INVOICE'
  | 'SETTLEMENT'
  | 'INFRASTRUCTURE'
  | 'REFUND';

export interface Transaction {
  readonly id: string;
  readonly referenceCode: string;
  readonly description: string;
  readonly counterpartyName: string;
  readonly amount: Money;
  readonly status: TransactionStatus;
  readonly direction: TransactionDirection;
  readonly category: TransactionCategory;
  readonly occurredAt: string;
}

export interface TransactionFilters extends FilterValues {
  status: TransactionStatus | '';
  direction: TransactionDirection | '';
  category: TransactionCategory | '';
  currency: CurrencyCode | '';
}

export interface TransactionListQuery extends SpringPageRequest {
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
