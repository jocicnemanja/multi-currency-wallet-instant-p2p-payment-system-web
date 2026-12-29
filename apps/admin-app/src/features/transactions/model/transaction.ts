import type { CurrencyCode, Money } from '@repo/money';
import type { IsoDateString, IsoTimestampString } from '@repo/platform';
import type { PageRequest } from '@repo/sdk';

export const TRANSACTION_STATUSES = ['PENDING', 'POSTED', 'FAILED', 'REVERSED'] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const TRANSACTION_DIRECTIONS = ['CREDIT', 'DEBIT'] as const;
export type TransactionDirection = (typeof TRANSACTION_DIRECTIONS)[number];

export const TRANSACTION_CATEGORIES = [
  'INVOICE',
  'SETTLEMENT',
  'PAYROLL',
  'SUBSCRIPTION',
  'INFRASTRUCTURE',
  'REFUND',
] as const;
export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];

export const TRANSACTION_SORT_FIELDS = [
  'referenceCode',
  'description',
  'counterpartyName',
  'category',
  'amountMinor',
  'status',
  'occurredAt',
] as const;
export type TransactionSortField = (typeof TRANSACTION_SORT_FIELDS)[number];

export interface Transaction {
  readonly id: string;
  readonly referenceCode: string;
  readonly description: string;
  readonly counterpartyName: string | null;
  readonly amount: Money;
  readonly status: TransactionStatus;
  readonly direction: TransactionDirection;
  readonly category: TransactionCategory;
  readonly occurredAt: IsoTimestampString;
  readonly createdAt: IsoTimestampString;
}

export interface TransactionStatusAction {
  readonly label: string;
  readonly nextStatus: TransactionStatus;
}

export interface CreateTransactionInput {
  readonly description: string;
  readonly counterpartyName: string | null;
  readonly amount: Money;
  readonly direction: TransactionDirection;
  readonly category: TransactionCategory;
  readonly occurredAt: IsoDateString;
}

export type UpdateTransactionInput = Partial<CreateTransactionInput>;

export type TransactionFilterCriteria = {
  readonly status: TransactionStatus | '';
  readonly direction: TransactionDirection | '';
  readonly category: TransactionCategory | '';
  readonly currency: CurrencyCode | '';
};

export interface TransactionListQuery extends PageRequest {
  readonly search?: string;
  readonly status?: TransactionStatus;
  readonly direction?: TransactionDirection;
  readonly category?: TransactionCategory;
  readonly currency?: CurrencyCode;
}

export type TransactionExportQuery = Omit<TransactionListQuery, 'page' | 'size'>;

export interface CurrencyTotals {
  readonly currency: CurrencyCode;
  readonly inflow: Money;
  readonly outflow: Money;
  readonly net: Money;
  readonly count: number;
}

export interface TransactionFormatOptions {
  readonly locale: string;
  readonly timeZone: string;
}
