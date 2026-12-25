import { describe, expect, it } from 'vitest';
import { isAppError } from '@repo/utils';
import { DEFAULT_TRANSACTION_FILTERS } from '../domain/transaction.rules';
import type { TransactionDto } from '../types/transaction.dto';
import { toFormFieldErrors, transactionFormMapper } from './transaction-form.mapper';
import { toTransactionRowView } from './transaction-view.mapper';
import { toTransactionListQuery, transactionMapper } from './transaction.mapper';

const DTO: TransactionDto = {
  id: 'tx_1',
  reference_code: 'INV-1',
  description: 'Annual renewal',
  counterparty_name: null,
  amount_minor: 125050,
  currency: 'USD',
  status: 'POSTED',
  direction: 'DEBIT',
  category: 'INVOICE',
  occurred_at: '2026-12-18T14:22:00Z',
  created_at: '2026-12-18T14:22:05Z',
};

describe('transactionMapper', () => {
  it('maps a DTO to the domain model', () => {
    expect(transactionMapper.fromDto(DTO)).toEqual({
      id: 'tx_1',
      referenceCode: 'INV-1',
      description: 'Annual renewal',
      counterpartyName: null,
      amount: { amountMinor: 125050, currency: 'USD' },
      status: 'POSTED',
      direction: 'DEBIT',
      category: 'INVOICE',
      occurredAt: '2026-12-18T14:22:00Z',
      createdAt: '2026-12-18T14:22:05Z',
    });
  });

  it.each([
    ['currency', { currency: 'XXX' }],
    ['status', { status: 'UNKNOWN' }],
    ['direction', { direction: 'SIDEWAYS' }],
    ['category', { category: 'OTHER' }],
  ])('rejects an unsupported %s', (_field, override) => {
    expect(() => transactionMapper.fromDto({ ...DTO, ...override })).toThrow(
      expect.toSatisfy(isAppError),
    );
  });

  it('maps only the provided fields of an update', () => {
    expect(transactionMapper.toUpdateDto({ counterpartyName: null })).toEqual({
      counterparty_name: null,
    });
  });
});

describe('toTransactionListQuery', () => {
  it('drops URL filter values outside the allowed sets', () => {
    const query = toTransactionListQuery({
      page: 0,
      size: 10,
      sort: { field: 'amountMinor', direction: 'desc' },
      search: '  cloud ',
      filters: { ...DEFAULT_TRANSACTION_FILTERS, status: 'BOGUS' as never, currency: 'EUR' },
    });
    expect(query).toMatchObject({ sort: 'amountMinor,desc', search: 'cloud', currency: 'EUR' });
    expect(query.status).toBeUndefined();
  });
});

describe('transactionFormMapper', () => {
  const transaction = transactionMapper.fromDto(DTO);
  const values = transactionFormMapper.toFormValues(transaction);

  it('converts between money and decimal input', () => {
    expect(values).toMatchObject({ amount: '1250.50', occurredAt: '2026-12-18' });
    expect(
      transactionFormMapper.toCreateInput({ ...values, counterpartyName: '  ' }),
    ).toMatchObject({ amount: transaction.amount, counterpartyName: null });
  });

  it('keeps the original time of day unless the date changes', () => {
    expect(transactionFormMapper.toUpdateInput(values, transaction).occurredAt).toBe(
      DTO.occurred_at,
    );
    expect(
      transactionFormMapper.toUpdateInput({ ...values, occurredAt: '2026-12-19' }, transaction)
        .occurredAt,
    ).toBe('2026-12-19');
  });

  it('translates wire field errors to form fields and ignores unknown ones', () => {
    expect(toFormFieldErrors({ amount_minor: ['Too large'], other: ['Nope'] })).toEqual([
      { field: 'amount', message: 'Too large' },
    ]);
  });
});

describe('toTransactionRowView', () => {
  it('pre-formats labels and tones for display', () => {
    const view = toTransactionRowView(transactionMapper.fromDto(DTO), {
      locale: 'en-US',
      timeZone: 'UTC',
    });
    expect(view).toMatchObject({
      counterparty: '—',
      statusLabel: 'Posted',
      statusTone: 'success',
      signedAmountLabel: '−$1,250.50',
      amountTone: 'danger',
      dateLabel: 'Dec 18, 2026',
    });
  });
});
