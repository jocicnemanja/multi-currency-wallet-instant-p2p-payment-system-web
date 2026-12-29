import { formatMinorToMajorString } from '@repo/money';
import { serializeCsv } from '@repo/platform';
import type { Transaction } from '../model/transaction';

const CSV_HEADER = [
  'id',
  'referenceCode',
  'description',
  'counterpartyName',
  'direction',
  'amount',
  'currency',
  'status',
  'category',
  'occurredAt',
] as const;

export interface TransactionsCsvFilenameOptions {
  readonly filtered?: boolean;
  readonly now?: Date;
}

export function buildTransactionsCsvFilename({
  filtered = false,
  now = new Date(),
}: TransactionsCsvFilenameOptions = {}): string {
  const suffix = filtered ? 'filtered-' : '';
  return `transactions-${suffix}${now.toISOString().slice(0, 10)}.csv`;
}

export function formatTransactionsCsv(transactions: readonly Transaction[]): string {
  const rows = transactions.map((tx) => [
    tx.id,
    tx.referenceCode,
    tx.description,
    tx.counterpartyName ?? '',
    tx.direction,
    formatMinorToMajorString(tx.amount),
    tx.amount.currency,
    tx.status,
    tx.category,
    tx.occurredAt,
  ]);
  return serializeCsv(CSV_HEADER, rows);
}
