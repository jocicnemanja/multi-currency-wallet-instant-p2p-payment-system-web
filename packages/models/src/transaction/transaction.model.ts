import type { IsoTimestampString, Money } from '@repo/utils';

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

const STATUS_SET: ReadonlySet<string> = new Set(TRANSACTION_STATUSES);
const DIRECTION_SET: ReadonlySet<string> = new Set(TRANSACTION_DIRECTIONS);
const CATEGORY_SET: ReadonlySet<string> = new Set(TRANSACTION_CATEGORIES);

export function isTransactionStatus(value: string): value is TransactionStatus {
  return STATUS_SET.has(value);
}

export function isTransactionDirection(value: string): value is TransactionDirection {
  return DIRECTION_SET.has(value);
}

export function isTransactionCategory(value: string): value is TransactionCategory {
  return CATEGORY_SET.has(value);
}

export interface Transaction {
  readonly id: string;
  readonly referenceCode: string;
  readonly description: string;
  readonly counterpartyName: string | null;
  readonly amount: Money;
  readonly status: TransactionStatus;
  readonly direction: TransactionDirection;
  readonly category: TransactionCategory | (string & {});
  readonly occurredAt: IsoTimestampString;
  readonly createdAt: IsoTimestampString;
}

export interface TransactionSummary {
  readonly totalInflow: Money;
  readonly totalOutflow: Money;
  readonly net: Money;
  readonly recordCount: number;
}
