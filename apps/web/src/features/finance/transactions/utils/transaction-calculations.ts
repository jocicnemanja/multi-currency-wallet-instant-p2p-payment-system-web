import { addMoney, createMoney, type CurrencyCode, type Money } from '@repo/utils';
import type { Transaction } from '../types/transaction.model';

export interface PageTotals {
  readonly pageInflow: Money;
  readonly pageOutflow: Money;
  readonly pageCount: number;
}

/**
 * Computes totals for the currently loaded page ONLY.
 * Always distinguish this from server-computed `summary` across the entire filtered dataset.
 */
export function calculatePageTotals(
  transactions: readonly Transaction[],
  currency: CurrencyCode,
): PageTotals {
  let pageInflow = createMoney(0, currency);
  let pageOutflow = createMoney(0, currency);

  for (const transaction of transactions) {
    if (transaction.amount.currency !== currency) {
      continue;
    }
    if (transaction.direction === 'CREDIT') {
      pageInflow = addMoney(pageInflow, transaction.amount);
    } else {
      pageOutflow = addMoney(pageOutflow, transaction.amount);
    }
  }

  return {
    pageInflow,
    pageOutflow,
    pageCount: transactions.length,
  };
}
