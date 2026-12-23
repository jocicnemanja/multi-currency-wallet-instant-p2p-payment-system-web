import { describe, expect, it } from 'vitest';
import { TRANSACTION_FORM_SCHEMA } from './transaction-form.schema';

describe('TRANSACTION_FORM_SCHEMA', () => {
  it('accepts valid transaction input', () => {
    const parsed = TRANSACTION_FORM_SCHEMA.safeParse({
      description: 'Cloud infrastructure',
      counterpartyName: 'AWS',
      amount: '125.50',
      currency: 'USD',
      direction: 'debit',
      category: 'Operations',
      occurredAt: '2026-01-10',
    });

    expect(parsed.success).toBe(true);
  });

  it('rejects excess precision for currency exponent', () => {
    const parsed = TRANSACTION_FORM_SCHEMA.safeParse({
      description: 'Invalid JPY amount',
      amount: '100.5',
      currency: 'JPY',
      direction: 'debit',
      category: 'Operations',
      occurredAt: '2026-01-10',
    });

    expect(parsed.success).toBe(false);
  });
});
