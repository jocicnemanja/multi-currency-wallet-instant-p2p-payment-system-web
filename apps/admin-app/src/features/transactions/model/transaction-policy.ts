import type { CurrencyCode, Money } from '@repo/types';
import { addMoney, createMoney, subtractMoney } from '@repo/utils';
import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_DIRECTIONS,
  TRANSACTION_SORT_FIELDS,
  TRANSACTION_STATUSES,
  type CurrencyTotals,
  type Transaction,
  type TransactionCategory,
  type TransactionDirection,
  type TransactionSortField,
  type TransactionStatus,
  type TransactionStatusAction,
} from './transaction';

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
