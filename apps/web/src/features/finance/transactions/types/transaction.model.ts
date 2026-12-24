import type {
  Transaction,
  TransactionCategory,
  TransactionDirection,
  TransactionStatus,
  TransactionSummary,
} from '@repo/models';
import type { NormalizedCollection } from '@repo/utils';

export type {
  Transaction,
  TransactionCategory,
  TransactionDirection,
  TransactionStatus,
  TransactionSummary,
};

export interface TransactionsPageResult {
  readonly collection: NormalizedCollection<Transaction>;
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly summary: TransactionSummary;
}
