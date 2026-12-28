import { formatMinorToMajorString } from '@repo/money';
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

function escapeCsvCell(raw: string): string {
  return /[",\r\n]/.test(raw) ? `"${raw.replace(/"/g, '""')}"` : raw;
}

export function formatTransactionsCsv(transactions: readonly Transaction[]): string {
  const rows = transactions.map((tx) =>
    [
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
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [CSV_HEADER.join(','), ...rows].join('\n');
}
