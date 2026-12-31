import { createMoney } from '@repo/money';
import { describe, expect, it } from 'vitest';
import type { Wallet } from './wallet';
import {
  canCloseWallet,
  canEditWallet,
  getAvailableWalletStatusAction,
  getCloseWalletBlockerReason,
  getWalletTotalBalance,
  isValidWalletStatusTransition,
  isWalletAccountType,
  isWalletSortField,
  isWalletStatus,
  summarizeWalletsByCurrency,
} from './wallet-policy';

function makeWallet(overrides: Partial<Wallet> = {}): Wallet {
  return {
    id: 'wlt-1',
    walletCode: 'WLT-2026-0001',
    label: 'Primary Operating',
    ownerId: 'org-acme-01',
    ownerName: 'Acme Corp',
    accountType: 'MERCHANT',
    availableBalance: createMoney(10000, 'USD'),
    reservedBalance: createMoney(2500, 'USD'),
    dailyLimit: createMoney(500000, 'USD'),
    status: 'ACTIVE',
    createdAt: '2026-01-10T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('wallet-policy', () => {
  it('validates status, account type, and sort field guards', () => {
    expect(isWalletStatus('ACTIVE')).toBe(true);
    expect(isWalletStatus('FROZEN')).toBe(true);
    expect(isWalletStatus('CLOSED')).toBe(true);
    expect(isWalletStatus('PENDING')).toBe(false);

    expect(isWalletAccountType('CUSTOMER')).toBe(true);
    expect(isWalletAccountType('MERCHANT')).toBe(true);
    expect(isWalletAccountType('TREASURY')).toBe(true);
    expect(isWalletAccountType('ESCROW')).toBe(true);
    expect(isWalletAccountType('SAVINGS')).toBe(false);

    expect(isWalletSortField('walletCode')).toBe(true);
    expect(isWalletSortField('availableBalanceMinor')).toBe(true);
    expect(isWalletSortField('reservedBalanceMinor')).toBe(true);
    expect(isWalletSortField('updatedAt')).toBe(true);
    expect(isWalletSortField('dailyLimit')).toBe(false);
  });

  it('computes derived total balance and rejects mixed currencies or overflow', () => {
    expect(getWalletTotalBalance(makeWallet())).toEqual(createMoney(12500, 'USD'));
    expect(
      getWalletTotalBalance(
        makeWallet({
          availableBalance: createMoney(0, 'JPY'),
          reservedBalance: createMoney(0, 'JPY'),
        }),
      ),
    ).toEqual(createMoney(0, 'JPY'));

    expect(() =>
      getWalletTotalBalance({
        availableBalance: createMoney(Number.MAX_SAFE_INTEGER, 'USD'),
        reservedBalance: createMoney(1, 'USD'),
      }),
    ).toThrow(RangeError);

    expect(() =>
      getWalletTotalBalance({
        availableBalance: createMoney(100, 'USD'),
        reservedBalance: createMoney(100, 'EUR'),
      }),
    ).toThrow(RangeError);
  });

  it('enforces the complete 3x3 status transition matrix and actions', () => {
    expect(getAvailableWalletStatusAction('ACTIVE')).toEqual({
      label: 'Freeze',
      nextStatus: 'FROZEN',
      requiresConfirmation: true,
    });
    expect(getAvailableWalletStatusAction('FROZEN')).toEqual({
      label: 'Unfreeze',
      nextStatus: 'ACTIVE',
      requiresConfirmation: false,
    });
    expect(getAvailableWalletStatusAction('CLOSED')).toBeNull();

    expect(isValidWalletStatusTransition('ACTIVE', 'ACTIVE')).toBe(false);
    expect(isValidWalletStatusTransition('ACTIVE', 'FROZEN')).toBe(true);
    expect(isValidWalletStatusTransition('ACTIVE', 'CLOSED')).toBe(true);

    expect(isValidWalletStatusTransition('FROZEN', 'ACTIVE')).toBe(true);
    expect(isValidWalletStatusTransition('FROZEN', 'FROZEN')).toBe(false);
    expect(isValidWalletStatusTransition('FROZEN', 'CLOSED')).toBe(true);

    expect(isValidWalletStatusTransition('CLOSED', 'ACTIVE')).toBe(false);
    expect(isValidWalletStatusTransition('CLOSED', 'FROZEN')).toBe(false);
    expect(isValidWalletStatusTransition('CLOSED', 'CLOSED')).toBe(false);
  });

  it('enforces edit and zero-balance close guards with descriptive blocker reasons', () => {
    const activeNonZero = makeWallet();
    expect(canEditWallet(activeNonZero)).toBe(true);
    expect(canCloseWallet(activeNonZero)).toBe(false);
    expect(getCloseWalletBlockerReason(activeNonZero)).toBe(
      'Available and reserved balances must be zero before closing.',
    );

    const onlyAvailable = makeWallet({ reservedBalance: createMoney(0, 'USD') });
    expect(canCloseWallet(onlyAvailable)).toBe(false);
    expect(getCloseWalletBlockerReason(onlyAvailable)).toBe(
      'Available balance must be zero before closing.',
    );

    const onlyReserved = makeWallet({ availableBalance: createMoney(0, 'USD') });
    expect(canCloseWallet(onlyReserved)).toBe(false);
    expect(getCloseWalletBlockerReason(onlyReserved)).toBe(
      'Reserved balance must be zero before closing.',
    );

    const activeZero = makeWallet({
      availableBalance: createMoney(0, 'USD'),
      reservedBalance: createMoney(0, 'USD'),
    });
    expect(canCloseWallet(activeZero)).toBe(true);
    expect(getCloseWalletBlockerReason(activeZero)).toBeNull();

    const frozenZero = makeWallet({
      status: 'FROZEN',
      availableBalance: createMoney(0, 'USD'),
      reservedBalance: createMoney(0, 'USD'),
    });
    expect(canEditWallet(frozenZero)).toBe(true);
    expect(canCloseWallet(frozenZero)).toBe(true);
    expect(getCloseWalletBlockerReason(frozenZero)).toBeNull();

    const closed = makeWallet({
      status: 'CLOSED',
      availableBalance: createMoney(0, 'USD'),
      reservedBalance: createMoney(0, 'USD'),
    });
    expect(canEditWallet(closed)).toBe(false);
    expect(canCloseWallet(closed)).toBe(false);
    expect(getCloseWalletBlockerReason(closed)).toBe('Wallet is already closed.');
  });

  it('aggregates balances strictly per currency without mixing currencies', () => {
    expect(summarizeWalletsByCurrency([])).toEqual([]);

    const summaries = summarizeWalletsByCurrency([
      makeWallet({
        id: 'w1',
        status: 'ACTIVE',
        availableBalance: createMoney(10000, 'USD'),
        reservedBalance: createMoney(2500, 'USD'),
      }),
      makeWallet({
        id: 'w2',
        status: 'FROZEN',
        availableBalance: createMoney(5000, 'USD'),
        reservedBalance: createMoney(500, 'USD'),
      }),
      makeWallet({
        id: 'w3',
        status: 'CLOSED',
        availableBalance: createMoney(0, 'USD'),
        reservedBalance: createMoney(0, 'USD'),
      }),
      makeWallet({
        id: 'w4',
        status: 'ACTIVE',
        availableBalance: createMoney(245000, 'JPY'),
        reservedBalance: createMoney(15000, 'JPY'),
        dailyLimit: createMoney(5000000, 'JPY'),
      }),
      makeWallet({
        id: 'w5',
        status: 'ACTIVE',
        availableBalance: createMoney(12500, 'KWD'),
        reservedBalance: createMoney(2500, 'KWD'),
        dailyLimit: createMoney(100000, 'KWD'),
      }),
    ]);

    expect(summaries).toEqual([
      {
        currency: 'USD',
        available: createMoney(15000, 'USD'),
        reserved: createMoney(3000, 'USD'),
        total: createMoney(18000, 'USD'),
        walletCount: 3,
        activeCount: 1,
        frozenCount: 1,
      },
      {
        currency: 'JPY',
        available: createMoney(245000, 'JPY'),
        reserved: createMoney(15000, 'JPY'),
        total: createMoney(260000, 'JPY'),
        walletCount: 1,
        activeCount: 1,
        frozenCount: 0,
      },
      {
        currency: 'KWD',
        available: createMoney(12500, 'KWD'),
        reserved: createMoney(2500, 'KWD'),
        total: createMoney(15000, 'KWD'),
        walletCount: 1,
        activeCount: 1,
        frozenCount: 0,
      },
    ]);
  });
});
