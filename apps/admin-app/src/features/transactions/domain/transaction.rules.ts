import type { CurrencyCode, Money, SortState, Tone } from '@repo/types';
import { addMoney, createMoney, formatMinorToMajorString, subtractMoney } from '@repo/utils';
import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_DIRECTIONS,
  TRANSACTION_SORT_FIELDS,
  TRANSACTION_STATUSES,
  type CurrencyTotals,
  type Transaction,
  type TransactionCategory,
  type TransactionDirection,
  type TransactionFilters,
  type TransactionSortField,
  type TransactionStatus,
  type TransactionStatusAction,
} from '../types/transaction.types';

export const DEFAULT_TRANSACTION_PAGE_SIZE = 10;

export const DEFAULT_TRANSACTION_SORT: SortState<TransactionSortField> = {
  field: 'occurredAt',
  direction: 'desc',
};

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  status: '',
  direction: '',
  category: '',
  currency: '',
};

const STATUS_SET: ReadonlySet<string> = new Set(TRANSACTION_STATUSES);
const DIRECTION_SET: ReadonlySet<string> = new Set(TRANSACTION_DIRECTIONS);
const CATEGORY_SET: ReadonlySet<string> = new Set(TRANSACTION_CATEGORIES);
const SORT_FIELD_SET: ReadonlySet<string> = new Set(TRANSACTION_SORT_FIELDS);

export function isTransactionStatus(value: string): value is TransactionStatus {
  return STATUS_SET.has(value);
}

export function isTransactionDirection(value: string): value is TransactionDirection {
  return DIRECTION_SET.has(value);
}

export function isTransactionCategory(value: string): value is TransactionCategory {
  return CATEGORY_SET.has(value);
}

export function isTransactionSortField(value: string): value is TransactionSortField {
  return SORT_FIELD_SET.has(value);
}

const STATUS_LABELS: Record<TransactionStatus, string> = {
  PENDING: 'Pending',
  POSTED: 'Posted',
  FAILED: 'Failed',
  REVERSED: 'Reversed',
};

const STATUS_TONES: Record<TransactionStatus, Tone> = {
  PENDING: 'warning',
  POSTED: 'success',
  FAILED: 'danger',
  REVERSED: 'neutral',
};

const DIRECTION_LABELS: Record<TransactionDirection, string> = {
  CREDIT: 'Credit (inflow)',
  DEBIT: 'Debit (outflow)',
};

const CATEGORY_LABELS: Record<TransactionCategory, string> = {
  INVOICE: 'Invoice',
  SETTLEMENT: 'Settlement',
  PAYROLL: 'Payroll',
  SUBSCRIPTION: 'Subscription',
  INFRASTRUCTURE: 'Infrastructure',
  REFUND: 'Refund',
};

export function getTransactionStatusLabel(status: TransactionStatus): string {
  return STATUS_LABELS[status];
}

export function getTransactionStatusTone(status: TransactionStatus): Tone {
  return STATUS_TONES[status];
}

export function getTransactionDirectionLabel(direction: TransactionDirection): string {
  return DIRECTION_LABELS[direction];
}

export function getTransactionCategoryLabel(category: TransactionCategory): string {
  return CATEGORY_LABELS[category];
}

const STATUS_ACTIONS: Record<TransactionStatus, TransactionStatusAction | null> = {
  PENDING: { label: 'Mark Posted', nextStatus: 'POSTED' },
  POSTED: { label: 'Reverse', nextStatus: 'REVERSED' },
  FAILED: { label: 'Retry', nextStatus: 'PENDING' },
  REVERSED: null,
};

export function getAvailableStatusAction(
  status: TransactionStatus,
): TransactionStatusAction | null {
  return STATUS_ACTIONS[status];
}

/** Aggregates strictly per currency; mixed currencies are never added together. */
export function summarizeTransactionsByCurrency(
  transactions: readonly Transaction[],
): CurrencyTotals[] {
  const byCurrency = new Map<CurrencyCode, { inflow: Money; outflow: Money; count: number }>();

  for (const tx of transactions) {
    const currency = tx.amount.currency;
    const current = byCurrency.get(currency) ?? {
      inflow: createMoney(0, currency),
      outflow: createMoney(0, currency),
      count: 0,
    };

    if (tx.direction === 'CREDIT') {
      current.inflow = addMoney(current.inflow, tx.amount);
    } else {
      current.outflow = addMoney(current.outflow, tx.amount);
    }
    current.count += 1;
    byCurrency.set(currency, current);
  }

  return Array.from(byCurrency, ([currency, totals]) => ({
    currency,
    inflow: totals.inflow,
    outflow: totals.outflow,
    net: subtractMoney(totals.inflow, totals.outflow),
    count: totals.count,
  }));
}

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
