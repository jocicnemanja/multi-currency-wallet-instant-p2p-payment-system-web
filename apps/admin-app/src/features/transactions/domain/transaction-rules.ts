import { buildSpringPage } from '../../../api/mock-spring-page';
import { addMoney, createMoney, type CurrencyCode, type Money } from '../../../domain/money';
import { parseSortParam } from '../../../domain/table-params';
import type { SpringPage } from '../../../types/spring-page';
import type {
  Transaction,
  TransactionCategory,
  TransactionDirection,
  TransactionListQuery,
  TransactionSortField,
  TransactionStatus,
} from '../types/transaction';

const VALID_SORT_FIELDS: ReadonlySet<string> = new Set<TransactionSortField>([
  'referenceCode',
  'counterpartyName',
  'category',
  'amountMinor',
  'status',
  'occurredAt',
]);

export const TRANSACTION_STATUSES: readonly TransactionStatus[] = [
  'PENDING',
  'POSTED',
  'FAILED',
  'REVERSED',
];

export const TRANSACTION_DIRECTIONS: readonly TransactionDirection[] = ['CREDIT', 'DEBIT'];

export const TRANSACTION_CATEGORIES: readonly TransactionCategory[] = [
  'INVOICE',
  'SETTLEMENT',
  'PAYROLL',
  'SUBSCRIPTION',
  'INFRASTRUCTURE',
  'REFUND',
];

export const TRANSACTION_CURRENCIES: readonly CurrencyCode[] = ['USD', 'EUR', 'JPY', 'KWD'];

export function isTransactionSortField(field: string): field is TransactionSortField {
  return VALID_SORT_FIELDS.has(field);
}

/**
 * Pure business rule: filters transactions by search, status, direction, category, and currency.
 */
export function filterTransactions(
  transactions: readonly Transaction[],
  criteria: Pick<TransactionListQuery, 'search' | 'status' | 'direction' | 'category' | 'currency'>,
): Transaction[] {
  const normalizedSearch = criteria.search?.trim().toLowerCase() ?? '';

  return transactions.filter((tx) => {
    if (criteria.status && tx.status !== criteria.status) {
      return false;
    }
    if (criteria.direction && tx.direction !== criteria.direction) {
      return false;
    }
    if (criteria.category && tx.category !== criteria.category) {
      return false;
    }
    if (criteria.currency && tx.amount.currency !== criteria.currency) {
      return false;
    }
    if (normalizedSearch.length > 0) {
      const haystack = `${tx.referenceCode} ${tx.description} ${tx.counterpartyName} ${tx.category} ${tx.id}`.toLowerCase();
      if (!haystack.includes(normalizedSearch)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Pure business rule: deterministic Spring-style sorting (`field,asc|desc`).
 */
export function sortTransactions(
  transactions: readonly Transaction[],
  sortParam?: string,
): { items: Transaction[]; sorted: boolean } {
  const parsed = parseSortParam(sortParam ?? null);
  if (!parsed || !isTransactionSortField(parsed.field)) {
    return { items: [...transactions], sorted: false };
  }

  const { field, direction } = parsed;
  const multiplier = direction === 'asc' ? 1 : -1;

  const sortedItems = [...transactions].sort((a, b) => {
    if (field === 'amountMinor') {
      const signedA = a.direction === 'DEBIT' ? -a.amount.amountMinor : a.amount.amountMinor;
      const signedB = b.direction === 'DEBIT' ? -b.amount.amountMinor : b.amount.amountMinor;
      return (signedA - signedB) * multiplier;
    }
    return a[field].localeCompare(b[field], 'en', { sensitivity: 'base' }) * multiplier;
  });

  return { items: sortedItems, sorted: true };
}

/**
 * Pure business rule: computes a Spring Boot `Page<Transaction>` payload.
 */
export function queryTransactionsPage(
  transactions: readonly Transaction[],
  query: TransactionListQuery,
): SpringPage<Transaction> {
  const filtered = filterTransactions(transactions, query);
  const { items, sorted } = sortTransactions(filtered, query.sort);

  return buildSpringPage({
    items,
    page: query.page,
    size: query.size,
    sorted,
  });
}

export interface CurrencyTotals {
  readonly currency: CurrencyCode;
  readonly inflow: Money;
  readonly outflow: Money;
  readonly net: Money;
}

/**
 * Aggregates visible transactions strictly per currency (never adds mixed currencies).
 */
export function summarizeTransactionsByCurrency(
  transactions: readonly Transaction[],
): CurrencyTotals[] {
  const byCurrency = new Map<CurrencyCode, { inflow: Money; outflow: Money }>();

  for (const tx of transactions) {
    const ccy = tx.amount.currency;
    const current = byCurrency.get(ccy) ?? {
      inflow: createMoney(0, ccy),
      outflow: createMoney(0, ccy),
    };

    if (tx.direction === 'CREDIT') {
      current.inflow = addMoney(current.inflow, tx.amount);
    } else {
      current.outflow = addMoney(current.outflow, tx.amount);
    }

    byCurrency.set(ccy, current);
  }

  return Array.from(byCurrency.entries()).map(([currency, totals]) => ({
    currency,
    inflow: totals.inflow,
    outflow: totals.outflow,
    net: createMoney(totals.inflow.amountMinor - totals.outflow.amountMinor, currency),
  }));
}

/**
 * Pure state-machine guard for allowed transaction status transitions.
 */
export function getAvailableStatusAction(
  status: TransactionStatus,
): { label: string; nextStatus: TransactionStatus } | null {
  switch (status) {
    case 'PENDING':
      return { label: 'Mark Posted', nextStatus: 'POSTED' };
    case 'POSTED':
      return { label: 'Reverse', nextStatus: 'REVERSED' };
    case 'FAILED':
      return { label: 'Retry', nextStatus: 'PENDING' };
    case 'REVERSED':
      return null;
  }
}

export function getTransactionStatusLabel(status: TransactionStatus): string {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'POSTED':
      return 'Posted';
    case 'FAILED':
      return 'Failed';
    case 'REVERSED':
      return 'Reversed';
  }
}

export function getTransactionDirectionLabel(direction: TransactionDirection): string {
  return direction === 'CREDIT' ? 'Credit (+)' : 'Debit (-)';
}

export function getTransactionCategoryLabel(category: TransactionCategory): string {
  switch (category) {
    case 'INVOICE':
      return 'Invoice';
    case 'SETTLEMENT':
      return 'Settlement';
    case 'PAYROLL':
      return 'Payroll';
    case 'SUBSCRIPTION':
      return 'Subscription';
    case 'INFRASTRUCTURE':
      return 'Infrastructure';
    case 'REFUND':
      return 'Refund';
  }
}

export function formatTransactionDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}
