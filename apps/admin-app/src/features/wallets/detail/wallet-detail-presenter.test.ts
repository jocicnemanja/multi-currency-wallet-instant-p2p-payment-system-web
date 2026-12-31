import { createMoney } from '@repo/money';
import { describe, expect, it } from 'vitest';
import type { Wallet } from '../model/wallet';
import { toWalletDetailView } from './wallet-detail-presenter';

const FORMAT = { locale: 'en-US', timeZone: 'UTC' };

function makeWallet(overrides: Partial<Wallet> = {}): Wallet {
  return {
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
    ...overrides,
  };
}

describe('wallet-detail-presenter', () => {
  it('computes derived totalBalanceLabel and blocks close when balances are non-zero', () => {
    const view = toWalletDetailView(makeWallet(), FORMAT);
    expect(view.availableBalanceLabel).toBe('$12,500.00');
    expect(view.reservedBalanceLabel).toBe('$1,850.00');
    expect(view.totalBalanceLabel).toBe('$14,350.00');
    expect(view.dailyLimitLabel).toBe('$250,000.00');
    expect(view.canEdit).toBe(true);
    expect(view.canClose).toBe(false);
    expect(view.closeBlockerReason).toBe(
      'Available and reserved balances must be zero before closing.',
    );
    expect(view.statusActionLabel).toBe('Freeze');
    expect(view.statusActionRequiresConfirm).toBe(true);
  });

  it('allows close for zero-balance active and frozen wallets and disables actions for closed wallets', () => {
    const zeroFrozen = toWalletDetailView(
      makeWallet({
        status: 'FROZEN',
        availableBalance: createMoney(0, 'JPY'),
        reservedBalance: createMoney(0, 'JPY'),
        dailyLimit: createMoney(500_000, 'JPY'),
      }),
      FORMAT,
    );
    expect(zeroFrozen.totalBalanceLabel).toBe('¥0');
    expect(zeroFrozen.canEdit).toBe(true);
    expect(zeroFrozen.canClose).toBe(true);
    expect(zeroFrozen.closeBlockerReason).toBeNull();
    expect(zeroFrozen.statusActionLabel).toBe('Unfreeze');
    expect(zeroFrozen.statusActionRequiresConfirm).toBe(false);

    const closed = toWalletDetailView(
      makeWallet({
        status: 'CLOSED',
        availableBalance: createMoney(0, 'USD'),
        reservedBalance: createMoney(0, 'USD'),
      }),
      FORMAT,
    );
    expect(closed.canEdit).toBe(false);
    expect(closed.canClose).toBe(false);
    expect(closed.closeBlockerReason).toBe('Wallet is already closed.');
    expect(closed.statusActionLabel).toBeNull();
  });
});
