import { describe, expect, it } from 'vitest';

import { createMoney } from '@repo/utils';
import type { Transaction } from '../types/transaction';
import {
  getAvailableStatusAction,
  queryTransactionsPage,
  summarizeTransactionsByCurrency,
} from './transaction-rules';

const SAMPLE_TRANSACTIONS: readonly Transaction[] = [
  {
    id: 't-1',
    referenceCode: 'TXN-001',
    description: 'Enterprise license',
    counterpartyName: 'Acme Corp',
    amount: createMoney(50000, 'USD'),
    status: 'POSTED',
    direction: 'CREDIT',
    category: 'INVOICE',
    occurredAt: '2026-12-01T10:00:00Z',
    createdAt: '2026-12-01T10:00:05Z',
  },
  {
    id: 't-2',
    referenceCode: 'TXN-002',
    description: 'Cloud hosting',
    counterpartyName: 'AWS',
    amount: createMoney(12500, 'USD'),
    status: 'PENDING',
    direction: 'DEBIT',
    category: 'INFRASTRUCTURE',
    occurredAt: '2026-12-02T10:00:00Z',
    createdAt: '2026-12-02T10:00:05Z',
  },
  {
    id: 't-3',
    referenceCode: 'TXN-003',
    description: 'Tokyo colocation',
    counterpartyName: 'NTT',
    amount: createMoney(10000, 'JPY'),
    status: 'POSTED',
    direction: 'DEBIT',
    category: 'INFRASTRUCTURE',
    occurredAt: '2026-12-03T10:00:00Z',
    createdAt: '2026-12-03T10:00:05Z',
  },
];

describe('transaction-rules domain', () => {
  it('filters, sorts by signed minor-unit amount, and builds a PageResponse<Transaction>', () => {
    const page = queryTransactionsPage(SAMPLE_TRANSACTIONS, {
      page: 0,
      size: 2,
      sort: 'amountMinor,desc',
      currency: 'USD',
    });

    expect(page.totalElements).toBe(2);
    expect(page.totalPages).toBe(1);
    expect(page.first).toBe(true);
    expect(page.last).toBe(true);
    expect(page.content.map((tx) => tx.id)).toEqual(['t-1', 't-2']);
  });

  it('summarizes inflow, outflow, and net separately per currency without mixing currencies', () => {
    const totals = summarizeTransactionsByCurrency(SAMPLE_TRANSACTIONS);

    const usd = totals.find((t) => t.currency === 'USD');
    const jpy = totals.find((t) => t.currency === 'JPY');

    expect(usd?.inflow).toEqual({ amountMinor: 50000, currency: 'USD' });
    expect(usd?.outflow).toEqual({ amountMinor: 12500, currency: 'USD' });
    expect(usd?.net).toEqual({ amountMinor: 37500, currency: 'USD' });

    expect(jpy?.inflow).toEqual({ amountMinor: 0, currency: 'JPY' });
    expect(jpy?.outflow).toEqual({ amountMinor: 10000, currency: 'JPY' });
    expect(jpy?.net).toEqual({ amountMinor: -10000, currency: 'JPY' });
  });

  it('enforces valid status transitions', () => {
    expect(getAvailableStatusAction('PENDING')?.nextStatus).toBe('POSTED');
    expect(getAvailableStatusAction('POSTED')?.nextStatus).toBe('REVERSED');
    expect(getAvailableStatusAction('FAILED')?.nextStatus).toBe('PENDING');
    expect(getAvailableStatusAction('REVERSED')).toBeNull();
  });
});
