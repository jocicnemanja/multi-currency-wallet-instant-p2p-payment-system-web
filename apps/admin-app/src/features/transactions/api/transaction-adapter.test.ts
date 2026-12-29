import { isAppError } from '@repo/platform';
import { describe, expect, it } from 'vitest';
import type { TransactionFilterCriteria } from '../model/transaction';
import { toTransactionListQuery, transactionAdapter } from './transaction-adapter';
import type { TransactionDto } from './transaction-contracts';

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

const EMPTY_FILTERS: TransactionFilterCriteria = {
  status: '',
  direction: '',
  category: '',
  currency: '',
};

describe('transactionAdapter', () => {
  it('maps a DTO to the domain model', () => {
    expect(transactionAdapter.fromDto(DTO)).toEqual({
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
    expect(() => transactionAdapter.fromDto({ ...DTO, ...override })).toThrow(
      expect.toSatisfy(isAppError),
    );
  });

  it('maps only the provided fields of an update', () => {
    expect(transactionAdapter.toUpdateDto({ counterpartyName: null })).toEqual({
      counterparty_name: null,
    });
  });
});

describe('toTransactionListQuery', () => {
  it('drops URL filter values and sort fields outside the allowed sets', () => {
    const query = toTransactionListQuery({
      page: 0,
      size: 10,
      sort: { field: 'amountMinor', direction: 'desc' },
      search: '  cloud ',
      filters: { ...EMPTY_FILTERS, status: 'BOGUS' as never, currency: 'EUR' },
    });
    expect(query).toMatchObject({ sort: 'amountMinor,desc', search: 'cloud', currency: 'EUR' });
    expect(query.status).toBeUndefined();

    const invalidSortQuery = toTransactionListQuery({
      page: 0,
      size: 10,
      sort: { field: 'hackedField' as never, direction: 'asc' },
      search: '',
      filters: EMPTY_FILTERS,
    });
    expect(invalidSortQuery.sort).toBeUndefined();
  });
});
