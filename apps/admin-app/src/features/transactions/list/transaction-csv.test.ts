import { describe, expect, it } from 'vitest';
import { createMoney } from '@repo/money';
import type { Transaction } from '../model/transaction';
import { buildTransactionsCsvFilename, formatTransactionsCsv } from './transaction-csv';

describe('buildTransactionsCsvFilename', () => {
  it('builds a dated filename for unfiltered exports', () => {
    const now = new Date('2026-12-29T08:15:30Z');
    expect(buildTransactionsCsvFilename({ now })).toBe('transactions-2026-12-29.csv');
  });

  it('includes a filtered segment when filtered is true', () => {
    const now = new Date('2026-12-29T08:15:30Z');
    expect(buildTransactionsCsvFilename({ filtered: true, now })).toBe(
      'transactions-filtered-2026-12-29.csv',
    );
  });
});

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

  it('neutralizes spreadsheet formula injection in user-controlled text fields', () => {
    const dangerous: Transaction = {
      id: 'tx_2',
      referenceCode: 'REF-2',
      description: '=CMD|\' /C calc\'!A0',
      counterpartyName: '@MaliciousVendor',
      amount: createMoney(5000, 'EUR'),
      status: 'PENDING',
      direction: 'CREDIT',
      category: 'INVOICE',
      occurredAt: '2026-12-02T10:00:00Z',
      createdAt: '2026-12-02T10:00:05Z',
    };

    const [, row] = formatTransactionsCsv([dangerous]).split('\n');
    expect(row).toContain(',\'=CMD|\' /C calc\'!A0,\'@MaliciousVendor,');
    expect(row).toContain(',50.00,EUR,');
  });
});
