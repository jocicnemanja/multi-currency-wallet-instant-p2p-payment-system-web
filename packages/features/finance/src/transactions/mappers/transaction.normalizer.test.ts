import { describe, expect, it } from 'vitest';
import {
  FinanceError,
  normalizeTransaction,
  normalizeTransactionsResponse,
  toCreateTransactionRequest,
  toTransactionFormValues,
} from './transaction.normalizer';

describe('transaction.normalizer', () => {
  it('maps raw DTO payloads into normalized domain models', () => {
    const normalized = normalizeTransactionsResponse({
      items: [
        {
          id: 'tx_1',
          reference_code: 'REF-001',
          description: 'Customer invoice payment',
          counterparty_name: 'Acme Corp',
          amount_minor: 250000,
          currency: 'USD',
          status: 'POSTED',
          direction: 'CREDIT',
          category: 'Revenue',
          occurred_at: '2026-01-12T10:00:00Z',
          created_at: '2026-01-12T10:00:05Z',
        },
      ],
      total_count: 1,
      page: 1,
      page_size: 25,
      summary: {
        total_inflow_minor: 250000,
        total_outflow_minor: 0,
        net_minor: 250000,
        currency: 'USD',
        record_count: 1,
      },
    });

    expect(normalized.collection.allIds).toEqual(['tx_1']);
    expect(normalized.collection.byId.tx_1?.amount).toEqual({ amountMinor: 250000, currency: 'USD' });
    expect(normalized.collection.byId.tx_1?.status).toBe('posted');
    expect(normalized.summary.net).toEqual({ amountMinor: 250000, currency: 'USD' });
  });

  it('throws FinanceError for unsupported currencies', () => {
    expect(() =>
      normalizeTransaction({
        id: 'tx_bad',
        reference_code: 'REF-BAD',
        description: 'Unknown',
        counterparty_name: null,
        amount_minor: 100,
        currency: 'XYZ',
        status: 'PENDING',
        direction: 'DEBIT',
        category: 'Other',
        occurred_at: '2026-01-12T10:00:00Z',
        created_at: '2026-01-12T10:00:05Z',
      }),
    ).toThrow(FinanceError);
  });

  it('maps form values back to CreateTransactionRequest using minor units', () => {
    expect(
      toCreateTransactionRequest({
        description: 'Office supplies',
        counterpartyName: 'Staples',
        amount: '19.99',
        currency: 'USD',
        direction: 'debit',
        category: 'Operations',
        occurredAt: '2026-01-12',
      }),
    ).toMatchObject({
      amount_minor: 1999,
      currency: 'USD',
      direction: 'DEBIT',
      counterparty_name: 'Staples',
    });
  });

  it('maps domain transactions back to form values for editing', () => {
    const formValues = toTransactionFormValues({
      id: 'tx_edit',
      referenceCode: 'REF-002',
      description: 'Annual license',
      counterpartyName: null,
      amount: { amountMinor: 4999, currency: 'USD' },
      status: 'posted',
      direction: 'debit',
      category: 'Software',
      occurredAt: '2026-02-01',
      createdAt: '2026-02-01T10:00:00Z',
    });

    expect(formValues).toEqual({
      description: 'Annual license',
      counterpartyName: '',
      amount: '49.99',
      currency: 'USD',
      direction: 'debit',
      category: 'Software',
      occurredAt: '2026-02-01',
    });
  });
});
