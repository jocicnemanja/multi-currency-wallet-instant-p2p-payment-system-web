import { describe, expect, it } from 'vitest';
import type { CurrencyCode } from '@repo/types';
import { createMoney } from '@repo/utils';
import type { Transaction, TransactionDirection } from './transaction';
import { getAvailableStatusAction, summarizeTransactionsByCurrency } from './transaction-policy';

function makeTransaction(
  direction: TransactionDirection,
  amountMinor: number,
  currency: CurrencyCode,
): Transaction {
  return {
    id: 'tx_1',
    referenceCode: 'REF-1',
    description: 'Hosting, "premium"',
    counterpartyName: null,
    amount: createMoney(amountMinor, currency),
    status: 'POSTED',
    direction,
    category: 'INFRASTRUCTURE',
    occurredAt: '2026-12-01T10:00:00Z',
    createdAt: '2026-12-01T10:00:05Z',
  };
}

describe('summarizeTransactionsByCurrency', () => {
  it('totals each currency separately', () => {
    const totals = summarizeTransactionsByCurrency([
      makeTransaction('CREDIT', 50000, 'USD'),
      makeTransaction('DEBIT', 12500, 'USD'),
      makeTransaction('DEBIT', 10000, 'JPY'),
    ]);

    expect(totals).toEqual([
      {
        currency: 'USD',
        inflow: createMoney(50000, 'USD'),
        outflow: createMoney(12500, 'USD'),
        net: createMoney(37500, 'USD'),
        count: 2,
      },
      {
        currency: 'JPY',
        inflow: createMoney(0, 'JPY'),
        outflow: createMoney(10000, 'JPY'),
        net: createMoney(-10000, 'JPY'),
        count: 1,
      },
    ]);
  });
});

describe('getAvailableStatusAction', () => {
  it.each([
    ['PENDING', 'POSTED'],
    ['POSTED', 'REVERSED'],
    ['FAILED', 'PENDING'],
    ['REVERSED', undefined],
  ] as const)('moves %s to %s', (status, nextStatus) => {
    expect(getAvailableStatusAction(status)?.nextStatus).toBe(nextStatus);
  });
});
