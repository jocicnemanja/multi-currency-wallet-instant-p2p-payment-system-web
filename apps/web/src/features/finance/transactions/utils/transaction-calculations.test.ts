import { describe, expect, it } from 'vitest';
import { createMoney } from '@repo/utils';
import { calculatePageTotals } from './transaction-calculations';

describe('calculatePageTotals', () => {
  it('sums credits and debits separately for the active currency', () => {
    const totals = calculatePageTotals(
      [
        {
          id: '1',
          referenceCode: 'R1',
          description: 'Sale',
          counterpartyName: null,
          amount: createMoney(5000, 'USD'),
          status: 'POSTED',
          direction: 'CREDIT',
          category: 'Revenue',
          occurredAt: '2026-01-01T00:00:00Z',
          createdAt: '2026-01-01T00:00:00Z',
        },
        {
          id: '2',
          referenceCode: 'R2',
          description: 'Hosting',
          counterpartyName: null,
          amount: createMoney(1200, 'USD'),
          status: 'POSTED',
          direction: 'DEBIT',
          category: 'Infra',
          occurredAt: '2026-01-01T00:00:00Z',
          createdAt: '2026-01-01T00:00:00Z',
        },
      ],
      'USD',
    );

    expect(totals).toEqual({
      pageInflow: { amountMinor: 5000, currency: 'USD' },
      pageOutflow: { amountMinor: 1200, currency: 'USD' },
      pageCount: 2,
    });
  });
});
