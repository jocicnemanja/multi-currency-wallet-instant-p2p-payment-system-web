import { addMoney, createMoney, type CurrencyCode, type Money } from '@repo/money';
import {
  WALLET_ACCOUNT_TYPES,
  WALLET_SORT_FIELDS,
  WALLET_STATUSES,
  type Wallet,
  type WalletAccountType,
  type WalletCurrencySummary,
  type WalletSortField,
  type WalletStatus,
  type WalletStatusAction,
} from './wallet';

const STATUS_SET: ReadonlySet<string> = new Set(WALLET_STATUSES);
const ACCOUNT_TYPE_SET: ReadonlySet<string> = new Set(WALLET_ACCOUNT_TYPES);
const SORT_FIELD_SET: ReadonlySet<string> = new Set(WALLET_SORT_FIELDS);

export function isWalletStatus(value: string): value is WalletStatus {
  return STATUS_SET.has(value);
}

export function isWalletAccountType(value: string): value is WalletAccountType {
  return ACCOUNT_TYPE_SET.has(value);
}

export function isWalletSortField(value: string): value is WalletSortField {
  return SORT_FIELD_SET.has(value);
}

export function getWalletTotalBalance(
  wallet: Pick<Wallet, 'availableBalance' | 'reservedBalance'>,
): Money {
  return addMoney(wallet.availableBalance, wallet.reservedBalance);
}

const STATUS_ACTIONS: Record<WalletStatus, WalletStatusAction | null> = {
  ACTIVE: { label: 'Freeze', nextStatus: 'FROZEN', requiresConfirmation: true },
  FROZEN: { label: 'Unfreeze', nextStatus: 'ACTIVE', requiresConfirmation: false },
  CLOSED: null,
};

export function getAvailableWalletStatusAction(status: WalletStatus): WalletStatusAction | null {
  return STATUS_ACTIONS[status];
}

const ALLOWED_TRANSITIONS: Record<WalletStatus, ReadonlySet<WalletStatus>> = {
  ACTIVE: new Set<WalletStatus>(['FROZEN', 'CLOSED']),
  FROZEN: new Set<WalletStatus>(['ACTIVE', 'CLOSED']),
  CLOSED: new Set<WalletStatus>(),
};

export function isValidWalletStatusTransition(current: WalletStatus, next: WalletStatus): boolean {
  return ALLOWED_TRANSITIONS[current].has(next);
}

export function canEditWallet(wallet: Pick<Wallet, 'status'>): boolean {
  return wallet.status !== 'CLOSED';
}

export function canCloseWallet(
  wallet: Pick<Wallet, 'status' | 'availableBalance' | 'reservedBalance'>,
): boolean {
  return (
    wallet.status !== 'CLOSED' &&
    wallet.availableBalance.amountMinor === 0 &&
    wallet.reservedBalance.amountMinor === 0
  );
}

export function getCloseWalletBlockerReason(
  wallet: Pick<Wallet, 'status' | 'availableBalance' | 'reservedBalance'>,
): string | null {
  if (wallet.status === 'CLOSED') {
    return 'Wallet is already closed.';
  }
  const hasAvailable = wallet.availableBalance.amountMinor > 0;
  const hasReserved = wallet.reservedBalance.amountMinor > 0;
  if (hasAvailable && hasReserved) {
    return 'Available and reserved balances must be zero before closing.';
  }
  if (hasAvailable) {
    return 'Available balance must be zero before closing.';
  }
  if (hasReserved) {
    return 'Reserved balance must be zero before closing.';
  }
  return null;
}

/** Aggregates wallet balances strictly per currency; mixed currencies are never added together. */
export function summarizeWalletsByCurrency(wallets: readonly Wallet[]): WalletCurrencySummary[] {
  const byCurrency = new Map<
    CurrencyCode,
    {
      available: Money;
      reserved: Money;
      walletCount: number;
      activeCount: number;
      frozenCount: number;
    }
  >();

  for (const wallet of wallets) {
    const currency = wallet.availableBalance.currency;
    const current = byCurrency.get(currency) ?? {
      available: createMoney(0, currency),
      reserved: createMoney(0, currency),
      walletCount: 0,
      activeCount: 0,
      frozenCount: 0,
    };

    current.available = addMoney(current.available, wallet.availableBalance);
    current.reserved = addMoney(current.reserved, wallet.reservedBalance);
    current.walletCount += 1;
    if (wallet.status === 'ACTIVE') {
      current.activeCount += 1;
    } else if (wallet.status === 'FROZEN') {
      current.frozenCount += 1;
    }
    byCurrency.set(currency, current);
  }

  return Array.from(byCurrency, ([currency, totals]) => ({
    currency,
    available: totals.available,
    reserved: totals.reserved,
    total: addMoney(totals.available, totals.reserved),
    walletCount: totals.walletCount,
    activeCount: totals.activeCount,
    frozenCount: totals.frozenCount,
  }));
}
