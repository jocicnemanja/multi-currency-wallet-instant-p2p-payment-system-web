import { createMoney } from '@repo/money';
import { AppError } from '@repo/platform';
import { describe, expect, it } from 'vitest';
import { toWalletExportQuery, toWalletListQuery, walletAdapter } from './wallet-adapter';
import type { WalletDto } from './wallet-contracts';

const VALID_DTO: WalletDto = {
  id: 'wlt-1001',
  wallet_code: 'WLT-2026-0001',
  label: 'Primary Operating USD',
  owner_id: 'org-nordic-01',
  owner_name: 'Nordic Freight AB',
  account_type: 'MERCHANT',
  currency: 'USD',
  available_balance_minor: 1_250_000,
  reserved_balance_minor: 185_000,
  daily_limit_minor: 25_000_000,
  status: 'ACTIVE',
  created_at: '2026-01-12T08:30:00.000Z',
  updated_at: '2026-12-18T14:20:00.000Z',
};

function expectValidationError(fn: () => unknown): AppError {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('VALIDATION_ERROR');
    return error as AppError;
  }
  throw new Error('Expected AppError with VALIDATION_ERROR');
}

describe('wallet-adapter', () => {
  it('maps valid DTOs across 0-, 2-, and 3-decimal currencies', () => {
    const usd = walletAdapter.fromDto(VALID_DTO);
    expect(usd).toEqual({
      id: 'wlt-1001',
      walletCode: 'WLT-2026-0001',
      label: 'Primary Operating USD',
      ownerId: 'org-nordic-01',
      ownerName: 'Nordic Freight AB',
      accountType: 'MERCHANT',
      availableBalance: createMoney(1_250_000, 'USD'),
      reservedBalance: createMoney(185_000, 'USD'),
      dailyLimit: createMoney(25_000_000, 'USD'),
      status: 'ACTIVE',
      createdAt: '2026-01-12T08:30:00.000Z',
      updatedAt: '2026-12-18T14:20:00.000Z',
    });

    const jpy = walletAdapter.fromDto({
      ...VALID_DTO,
      currency: 'JPY',
      available_balance_minor: 245_000,
      reserved_balance_minor: 0,
      daily_limit_minor: 10_000_000,
    });
    expect(jpy.availableBalance).toEqual(createMoney(245_000, 'JPY'));

    const kwd = walletAdapter.fromDto({
      ...VALID_DTO,
      currency: 'KWD',
      available_balance_minor: 45_250,
      reserved_balance_minor: 5_125,
      daily_limit_minor: 500_000,
    });
    expect(kwd.reservedBalance).toEqual(createMoney(5_125, 'KWD'));
  });

  it('rejects invalid enums, currencies, numeric bounds, sum overflow, and timestamps with PII-free messages', () => {
    const secretOwner = 'Sensitive Owner 12345';
    const errCurrency = expectValidationError(() =>
      walletAdapter.fromDto({ ...VALID_DTO, currency: 'XYZ' }),
    );
    expect(errCurrency.message).not.toContain('XYZ');

    expectValidationError(() => walletAdapter.fromDto({ ...VALID_DTO, status: 'PENDING' }));
    expectValidationError(() => walletAdapter.fromDto({ ...VALID_DTO, account_type: 'SAVINGS' }));
    expectValidationError(() =>
      walletAdapter.fromDto({ ...VALID_DTO, available_balance_minor: -1 }),
    );
    expectValidationError(() =>
      walletAdapter.fromDto({ ...VALID_DTO, reserved_balance_minor: -10 }),
    );
    expectValidationError(() => walletAdapter.fromDto({ ...VALID_DTO, daily_limit_minor: 0 }));
    expectValidationError(() => walletAdapter.fromDto({ ...VALID_DTO, daily_limit_minor: -50 }));
    expectValidationError(() =>
      walletAdapter.fromDto({ ...VALID_DTO, available_balance_minor: 12.5 }),
    );
    expectValidationError(() =>
      walletAdapter.fromDto({ ...VALID_DTO, available_balance_minor: Number.NaN }),
    );
    expectValidationError(() =>
      walletAdapter.fromDto({ ...VALID_DTO, reserved_balance_minor: Number.POSITIVE_INFINITY }),
    );
    expectValidationError(() =>
      walletAdapter.fromDto({
        ...VALID_DTO,
        available_balance_minor: Number.MAX_SAFE_INTEGER + 1,
      }),
    );
    expectValidationError(() =>
      walletAdapter.fromDto({
        ...VALID_DTO,
        available_balance_minor: Number.MAX_SAFE_INTEGER,
        reserved_balance_minor: 1,
      }),
    );
    expectValidationError(() => walletAdapter.fromDto({ ...VALID_DTO, created_at: 'not-a-date' }));
    expectValidationError(() => walletAdapter.fromDto({ ...VALID_DTO, updated_at: '' }));

    const emptyLabelError = expectValidationError(() =>
      walletAdapter.fromDto({ ...VALID_DTO, label: '   ', owner_name: secretOwner }),
    );
    expect(emptyLabelError.message).not.toContain(secretOwner);
    expect(emptyLabelError.context).toEqual({ field: 'label' });
  });

  it('serializes create and partial update DTOs without leaking immutable fields', () => {
    expect(
      walletAdapter.toCreateDto({
        label: 'Treasury KWD',
        ownerId: 'org-gulf-01',
        ownerName: 'Gulf Co',
        accountType: 'TREASURY',
        dailyLimit: createMoney(500_000, 'KWD'),
      }),
    ).toEqual({
      label: 'Treasury KWD',
      owner_id: 'org-gulf-01',
      owner_name: 'Gulf Co',
      account_type: 'TREASURY',
      currency: 'KWD',
      daily_limit_minor: 500_000,
    });

    const partial = walletAdapter.toUpdateDto({
      label: 'Renamed Wallet',
      dailyLimit: createMoney(750_000, 'USD'),
    });
    expect(partial).toEqual({
      label: 'Renamed Wallet',
      daily_limit_minor: 750_000,
    });
    expect('currency' in partial).toBe(false);
    expect('owner_id' in partial).toBe(false);
  });

  it('sanitizes list and export queries from URL parameters', () => {
    const query = toWalletListQuery({
      page: 1,
      size: 20,
      search: '  Nordic  ',
      sort: { field: 'availableBalanceMinor', direction: 'desc' },
      filters: {
        status: 'ACTIVE',
        accountType: 'INVALID' as never,
        currency: 'JPY',
      },
    });
    expect(query).toEqual({
      page: 1,
      size: 20,
      sort: 'availableBalanceMinor,desc',
      search: 'Nordic',
      status: 'ACTIVE',
      accountType: undefined,
      currency: 'JPY',
    });

    const bogusSortExport = toWalletExportQuery({
      page: 3,
      size: 50,
      search: '   ',
      sort: { field: 'secretField' as never, direction: 'asc' },
      filters: {
        status: 'UNKNOWN' as never,
        accountType: 'ESCROW',
        currency: 'ZZZ' as never,
      },
    });
    expect(bogusSortExport).toEqual({
      sort: undefined,
      search: undefined,
      status: undefined,
      accountType: 'ESCROW',
      currency: undefined,
    });
    expect('page' in bogusSortExport).toBe(false);
    expect('size' in bogusSortExport).toBe(false);
  });
});
