import { describe, expect, it } from 'vitest';
import { transactionFormSchema } from './transaction-form.schema';

const VALID = {
  description: 'Cloud infrastructure',
  counterpartyName: 'AWS',
  amount: '125.50',
  currency: 'USD',
  direction: 'DEBIT',
  category: 'INFRASTRUCTURE',
  occurredAt: '2026-01-10',
};

describe('transactionFormSchema', () => {
  it('accepts valid input', () => {
    expect(transactionFormSchema.safeParse(VALID).success).toBe(true);
  });

  it.each([
    ['excess precision for the currency', { amount: '100.5', currency: 'JPY' }],
    ['a zero amount', { amount: '0' }],
    ['a negative amount', { amount: '-5' }],
    ['a missing date', { occurredAt: '' }],
  ])('rejects %s', (_case, override) => {
    expect(transactionFormSchema.safeParse({ ...VALID, ...override }).success).toBe(false);
  });
});
