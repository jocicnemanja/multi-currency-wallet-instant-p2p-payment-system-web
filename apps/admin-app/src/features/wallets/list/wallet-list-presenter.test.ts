import { createMoney } from '@repo/money';
import { describe, expect, it } from 'vitest';
import type { Wallet } from '../model/wallet';
import { toWalletRowView, toWalletSummaryView } from './wallet-list-presenter';

const FORMAT = { locale: 'en-US', timeZone: 'UTC' };

function makeWallet(overrides: Partial<Wallet> = {}): Wallet {
  return {
    id: 'wlt-1',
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
    ...overrides,
  };
}

describe('wallet-list-presenter', () => {
  it('formats row view-models across statuses and 0-, 2-, and 3-decimal currencies', () => {
    const usdRow = toWalletRowView(makeWallet(), FORMAT);
    expect(usdRow.availableBalanceLabel).toBe('$12,500.00');
    expect(usdRow.reservedBalanceLabel).toBe('$1,850.00');
    expect(usdRow.statusLabel).toBe('Active');
    expect(usdRow.statusTone).toBe('success');
    expect(usdRow.statusActionLabel).toBe('Freeze');
    expect(usdRow.statusActionRequiresConfirm).toBe(true);
    expect(usdRow.accountTypeLabel).toBe('Merchant');

    const jpyFrozen = toWalletRowView(
      makeWallet({
        status: 'FROZEN',
        availableBalance: createMoney(245_000, 'JPY'),
        reservedBalance: createMoney(15_000, 'JPY'),
        dailyLimit: createMoney(10_000_000, 'JPY'),
      }),
      FORMAT,
    );
    expect(jpyFrozen.availableBalanceLabel).toBe('¥245,000');
    expect(jpyFrozen.reservedBalanceLabel).toBe('¥15,000');
    expect(jpyFrozen.statusLabel).toBe('Frozen');
    expect(jpyFrozen.statusTone).toBe('warning');
    expect(jpyFrozen.statusActionLabel).toBe('Unfreeze');
    expect(jpyFrozen.statusActionRequiresConfirm).toBe(false);

    const kwdClosed = toWalletRowView(
      makeWallet({
        status: 'CLOSED',
        availableBalance: createMoney(0, 'KWD'),
        reservedBalance: createMoney(5_125, 'KWD'),
        dailyLimit: createMoney(500_000, 'KWD'),
      }),
      FORMAT,
    );
    expect(kwdClosed.reservedBalanceLabel).toContain('5.125');
    expect(kwdClosed.statusLabel).toBe('Closed');
    expect(kwdClosed.statusTone).toBe('neutral');
    expect(kwdClosed.statusActionLabel).toBeNull();
    expect(kwdClosed.statusActionRequiresConfirm).toBe(false);
  });

  it('formats summary cards with singular/plural wallet counts and per-currency totals', () => {
    expect(
      toWalletSummaryView(
        {
          currency: 'USD',
          available: createMoney(1_250_000, 'USD'),
          reserved: createMoney(185_000, 'USD'),
          total: createMoney(1_435_000, 'USD'),
          walletCount: 1,
          activeCount: 1,
          frozenCount: 0,
        },
        'en-US',
      ),
    ).toEqual({
      currency: 'USD',
      walletsLabel: 'Current page (1 wallet)',
      availableLabel: '$12,500.00',
      reservedLabel: '$1,850.00',
      totalLabel: '$14,350.00',
    });

    expect(
      toWalletSummaryView(
        {
          currency: 'JPY',
          available: createMoney(245_000, 'JPY'),
          reserved: createMoney(15_000, 'JPY'),
          total: createMoney(260_000, 'JPY'),
          walletCount: 2,
          activeCount: 1,
          frozenCount: 1,
        },
        'en-US',
      ),
    ).toEqual({
      currency: 'JPY',
      walletsLabel: 'Current page (2 wallets)',
      availableLabel: '¥245,000',
      reservedLabel: '¥15,000',
      totalLabel: '¥260,000',
    });
  });
});
