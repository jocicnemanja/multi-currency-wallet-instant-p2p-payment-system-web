import { describe, expect, it } from 'vitest';
import { createMoney } from '@repo/utils';
import type { Transaction } from '../model/transaction';
import { toTransactionRowView, toTransactionSummaryView } from './transaction-list-presenter';

const SAMPLE: Transaction = {
  id: 'tx_1',
  referenceCode: 'INV-1',
  description: 'Annual renewal',
  counterpartyName: null,
  amount: createMoney(125050, 'USD'),
  status: 'POSTED',
  direction: 'DEBIT',
  category: 'INVOICE',
  occurredAt: '2026-12-18T14:22:00Z',
  createdAt: '2026-12-18T14:22:05Z',
};

describe('toTransactionRowView', () => {
  it('pre-formats labels and tones for table display', () => {
    const view = toTransactionRowView(SAMPLE, {
      locale: 'en-US',
      timeZone: 'UTC',
    });
    expect(view).toEqual({
      id: 'tx_1',
      referenceCode: 'INV-1',
      description: 'Annual renewal',
      counterparty: '—',
      categoryLabel: 'Invoice',
      statusLabel: 'Posted',
      statusTone: 'success',
      statusActionLabel: 'Reverse',
      dateLabel: 'Dec 18, 2026',
      signedAmountLabel: '−$1,250.50',
      amountTone: 'danger',
    });
  });
});

describe('toTransactionSummaryView', () => {
  it('formats inflow, outflow, net, and row counts per currency', () => {
    const view = toTransactionSummaryView(
      {
        currency: 'USD',
        inflow: createMoney(50000, 'USD'),
        outflow: createMoney(12500, 'USD'),
        net: createMoney(37500, 'USD'),
        count: 1,
      },
      'en-US',
    );
    expect(view).toEqual({
      currency: 'USD',
      rowsLabel: 'Current page (1 row)',
      inflowLabel: '$500.00',
      outflowLabel: '$125.00',
      netLabel: '$375.00',
    });
  });
});
