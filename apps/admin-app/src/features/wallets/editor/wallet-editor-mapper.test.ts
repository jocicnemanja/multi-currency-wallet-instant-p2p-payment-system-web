import { createMoney } from '@repo/money';
import { AppError } from '@repo/platform';
import { describe, expect, it } from 'vitest';
import type { Wallet } from '../model/wallet';
import {
  createEmptyWalletEditorValues,
  toWalletEditorFieldErrors,
  walletEditorMapper,
} from './wallet-editor-mapper';

const WALLET_USD: Wallet = {
  id: 'wlt-1001',
  walletCode: 'WLT-2026-0001',
  label: 'Primary Operating',
  ownerId: 'org-nordic-01',
  ownerName: 'Nordic Freight AB',
  accountType: 'MERCHANT',
  availableBalance: createMoney(1_250_000, 'USD'),
  reservedBalance: createMoney(185_000, 'USD'),
  dailyLimit: createMoney(25_000_000, 'USD'),
  status: 'ACTIVE',
  createdAt: '2026-01-12T08:30:00.000Z',
  updatedAt: '2026-12-18T14:20:00.000Z',
};

describe('wallet-editor-mapper', () => {
  it('round-trips form values across 0-, 2-, and 3-decimal currencies', () => {
    expect(createEmptyWalletEditorValues()).toEqual({
      label: '',
      ownerId: '',
      ownerName: '',
      accountType: 'CUSTOMER',
      currency: 'USD',
      dailyLimit: '',
    });

    const usdForm = walletEditorMapper.toFormValues(WALLET_USD);
    expect(usdForm).toEqual({
      label: 'Primary Operating',
      ownerId: 'org-nordic-01',
      ownerName: 'Nordic Freight AB',
      accountType: 'MERCHANT',
      currency: 'USD',
      dailyLimit: '250000.00',
    });

    const jpyForm = walletEditorMapper.toFormValues({
      ...WALLET_USD,
      availableBalance: createMoney(0, 'JPY'),
      reservedBalance: createMoney(0, 'JPY'),
      dailyLimit: createMoney(10_000_000, 'JPY'),
    });
    expect(jpyForm.dailyLimit).toBe('10000000');

    const kwdForm = walletEditorMapper.toFormValues({
      ...WALLET_USD,
      availableBalance: createMoney(0, 'KWD'),
      reservedBalance: createMoney(0, 'KWD'),
      dailyLimit: createMoney(500_125, 'KWD'),
    });
    expect(kwdForm.dailyLimit).toBe('500.125');

    expect(
      walletEditorMapper.toCreateInput({
        label: '  Tokyo Pool  ',
        ownerId: '  org-jp-01  ',
        ownerName: '  Kanto KK  ',
        accountType: 'TREASURY',
        currency: 'JPY',
        dailyLimit: '5000000',
      }),
    ).toEqual({
      label: 'Tokyo Pool',
      ownerId: 'org-jp-01',
      ownerName: 'Kanto KK',
      accountType: 'TREASURY',
      dailyLimit: createMoney(5_000_000, 'JPY'),
    });
  });

  it('omits immutable fields on update and rejects currency mutation', () => {
    const updateInput = walletEditorMapper.toUpdateInput(
      {
        label: '  Renamed Operating  ',
        ownerId: 'should-be-ignored',
        ownerName: '  Nordic Freight Group  ',
        accountType: 'TREASURY',
        currency: 'USD',
        dailyLimit: '300000.50',
      },
      WALLET_USD,
    );
    expect(updateInput).toEqual({
      label: 'Renamed Operating',
      ownerName: 'Nordic Freight Group',
      accountType: 'TREASURY',
      dailyLimit: createMoney(30_000_050, 'USD'),
    });
    expect('ownerId' in updateInput).toBe(false);
    expect('currency' in updateInput).toBe(false);

    expect(() =>
      walletEditorMapper.toUpdateInput(
        {
          label: 'Renamed',
          ownerId: WALLET_USD.ownerId,
          ownerName: WALLET_USD.ownerName,
          accountType: WALLET_USD.accountType,
          currency: 'EUR',
          dailyLimit: '300000.00',
        },
        WALLET_USD,
      ),
    ).toThrow(AppError);
  });

  it('maps snake_case wire field errors and ignores unknown fields', () => {
    expect(
      toWalletEditorFieldErrors({
        label: ['Too short'],
        owner_id: ['Already exists'],
        owner_name: ['Invalid name'],
        account_type: ['Unsupported type'],
        currency: ['Blocked currency'],
        daily_limit_minor: ['Exceeds cap'],
        unknown_field: ['Ignored'],
        empty_list: [],
      }),
    ).toEqual([
      { field: 'label', message: 'Too short' },
      { field: 'ownerId', message: 'Already exists' },
      { field: 'ownerName', message: 'Invalid name' },
      { field: 'accountType', message: 'Unsupported type' },
      { field: 'currency', message: 'Blocked currency' },
      { field: 'dailyLimit', message: 'Exceeds cap' },
    ]);
  });
});
