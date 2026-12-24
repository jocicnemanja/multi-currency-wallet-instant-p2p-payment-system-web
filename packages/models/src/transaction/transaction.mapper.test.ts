import { describe, expect, it } from 'vitest';
import { FinanceError, mapTransactionDto, mapTransactionSummaryDto } from './transaction.mapper';
import {
  isTransactionCategory,
  isTransactionDirection,
  isTransactionStatus,
} from './transaction.model';

describe('transaction.mapper', () => {
  it('maps a TransactionDto into a domain Transaction with Money value object', () => {
    const tx = mapTransactionDto({
      id: 'tx_1',
      reference_code: 'REF-001',
      description: 'Customer invoice payment',
      counterparty_name: 'Acme Corp',
      amount_minor: 250000,
      currency: 'USD',
      status: 'POSTED',
      direction: 'CREDIT',
      category: 'INVOICE',
      occurred_at: '2026-01-12T10:00:00Z',
      created_at: '2026-01-12T10:00:05Z',
    });

    expect(tx).toEqual({
      id: 'tx_1',
      referenceCode: 'REF-001',
      description: 'Customer invoice payment',
      counterpartyName: 'Acme Corp',
      amount: { amountMinor: 250000, currency: 'USD' },
      status: 'POSTED',
      direction: 'CREDIT',
      category: 'INVOICE',
      occurredAt: '2026-01-12T10:00:00Z',
      createdAt: '2026-01-12T10:00:05Z',
    });
  });

  it('throws FinanceError for unsupported currency codes', () => {
    expect(() =>
      mapTransactionDto({
        id: 'tx_bad',
        reference_code: 'REF-BAD',
        description: 'Unknown currency',
        counterparty_name: null,
        amount_minor: 100,
        currency: 'XYZ',
        status: 'PENDING',
        direction: 'DEBIT',
        category: 'REFUND',
        occurred_at: '2026-01-12T10:00:00Z',
        created_at: '2026-01-12T10:00:05Z',
      }),
    ).toThrow(FinanceError);
  });

  it('maps TransactionSummaryDto into Money fields', () => {
    const summary = mapTransactionSummaryDto({
      total_inflow_minor: 50000,
      total_outflow_minor: 12500,
      net_minor: 37500,
      currency: 'EUR',
      record_count: 2,
    });

    expect(summary).toEqual({
      totalInflow: { amountMinor: 50000, currency: 'EUR' },
      totalOutflow: { amountMinor: 12500, currency: 'EUR' },
      net: { amountMinor: 37500, currency: 'EUR' },
      recordCount: 2,
    });
  });

  it('validates transaction enum type guards', () => {
    expect(isTransactionStatus('POSTED')).toBe(true);
    expect(isTransactionStatus('posted')).toBe(false);
    expect(isTransactionDirection('CREDIT')).toBe(true);
    expect(isTransactionDirection('credit')).toBe(false);
    expect(isTransactionCategory('SETTLEMENT')).toBe(true);
    expect(isTransactionCategory('UNKNOWN')).toBe(false);
  });
});
