import type { IsoTimestampString, Money, NormalizedCollection } from '@repo/utils';

export type TransactionStatus = 'pending' | 'posted' | 'failed' | 'reversed';
export type TransactionDirection = 'debit' | 'credit';

export interface Transaction {
  readonly id: string;
  readonly referenceCode: string;
  readonly description: string;
  readonly counterpartyName: string | null;
  readonly amount: Money;
  readonly status: TransactionStatus;
  readonly direction: TransactionDirection;
  readonly category: string;
  readonly occurredAt: IsoTimestampString;
  readonly createdAt: IsoTimestampString;
}

export interface TransactionSummary {
  readonly totalInflow: Money;
  readonly totalOutflow: Money;
  readonly net: Money;
  readonly recordCount: number;
}

export interface TransactionsPageResult {
  readonly collection: NormalizedCollection<Transaction>;
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly summary: TransactionSummary;
}
