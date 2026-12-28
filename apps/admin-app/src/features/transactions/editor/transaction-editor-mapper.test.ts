import { describe, expect, it } from 'vitest';
import { createMoney } from '@repo/utils';
import type { Transaction } from '../model/transaction';
import { toEditorFieldErrors, transactionEditorMapper } from './transaction-editor-mapper';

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

describe('transactionEditorMapper', () => {
  const values = transactionEditorMapper.toFormValues(SAMPLE);

  it('converts between money and decimal input', () => {
    expect(values).toMatchObject({ amount: '1250.50', occurredAt: '2026-12-18' });
    expect(
      transactionEditorMapper.toCreateInput({ ...values, counterpartyName: '  ' }),
    ).toMatchObject({ amount: SAMPLE.amount, counterpartyName: null });
  });

  it('keeps the original time of day unless the date changes', () => {
    expect(transactionEditorMapper.toUpdateInput(values, SAMPLE).occurredAt).toBe(
      SAMPLE.occurredAt,
    );
    expect(
      transactionEditorMapper.toUpdateInput({ ...values, occurredAt: '2026-12-19' }, SAMPLE)
        .occurredAt,
    ).toBe('2026-12-19');
  });

  it('translates wire field errors to form fields and ignores unknown ones', () => {
    expect(toEditorFieldErrors({ amount_minor: ['Too large'], other: ['Nope'] })).toEqual([
      { field: 'amount', message: 'Too large' },
    ]);
  });
});
