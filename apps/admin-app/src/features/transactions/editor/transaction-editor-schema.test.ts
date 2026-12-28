import { describe, expect, it } from 'vitest';
import { transactionEditorSchema } from './transaction-editor-schema';

const VALID = {
  description: 'Cloud infrastructure',
  counterpartyName: 'AWS',
  amount: '125.50',
  currency: 'USD',
  direction: 'DEBIT',
  category: 'INFRASTRUCTURE',
  occurredAt: '2026-01-10',
};

describe('transactionEditorSchema', () => {
  it('accepts valid input', () => {
    expect(transactionEditorSchema.safeParse(VALID).success).toBe(true);
  });

  it.each([
    ['excess precision for the currency', { amount: '100.5', currency: 'JPY' }],
    ['a zero amount', { amount: '0' }],
    ['a negative amount', { amount: '-5' }],
    ['a missing date', { occurredAt: '' }],
  ])('rejects %s', (_case, override) => {
    expect(transactionEditorSchema.safeParse({ ...VALID, ...override }).success).toBe(false);
  });
});
