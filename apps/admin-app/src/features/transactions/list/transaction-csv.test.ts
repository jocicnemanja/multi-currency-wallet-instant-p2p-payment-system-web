import { describe, expect, it } from 'vitest';
import { createMoney } from '@repo/money';
import type { Transaction } from '../model/transaction';
import { formatTransactionsCsv } from './transaction-csv';

describe('formatTransactionsCsv', () => {
  it('escapes quotes and commas and writes major-unit amounts', () => {
    const sample: Transaction = {
      id: 'tx_1',
      referenceCode: 'REF-1',
      description: 'Hosting, "premium"',
      counterpartyName: null,
      amount: createMoney(1250, 'USD'),
      status: 'POSTED',
      direction: 'DEBIT',
      category: 'INFRASTRUCTURE',
      occurredAt: '2026-12-01T10:00:00Z',
      createdAt: '2026-12-01T10:00:05Z',
    };

    const [, row] = formatTransactionsCsv([sample]).split('\n');
    expect(row).toContain('"Hosting, ""premium"""');
    expect(row).toContain(',12.50,USD,');
  });
});
