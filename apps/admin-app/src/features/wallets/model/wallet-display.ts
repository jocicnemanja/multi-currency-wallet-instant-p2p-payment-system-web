import type { WalletAccountType, WalletStatus } from './wallet';

export type WalletStatusTone = 'neutral' | 'success' | 'warning' | 'danger';
export type WalletAccountTypeTone = 'neutral' | 'info' | 'warning';

const STATUS_LABELS: Record<WalletStatus, string> = {
  ACTIVE: 'Active',
  FROZEN: 'Frozen',
  CLOSED: 'Closed',
};

const STATUS_TONES: Record<WalletStatus, WalletStatusTone> = {
  ACTIVE: 'success',
  FROZEN: 'warning',
  CLOSED: 'neutral',
};

const ACCOUNT_TYPE_LABELS: Record<WalletAccountType, string> = {
  CUSTOMER: 'Customer',
  MERCHANT: 'Merchant',
  TREASURY: 'Treasury',
  ESCROW: 'Escrow',
};

const ACCOUNT_TYPE_TONES: Record<WalletAccountType, WalletAccountTypeTone> = {
  CUSTOMER: 'neutral',
  MERCHANT: 'info',
  TREASURY: 'warning',
  ESCROW: 'info',
};

export function getWalletStatusLabel(status: WalletStatus): string {
  return STATUS_LABELS[status];
}

export function getWalletStatusTone(status: WalletStatus): WalletStatusTone {
  return STATUS_TONES[status];
}

export function getWalletAccountTypeLabel(accountType: WalletAccountType): string {
  return ACCOUNT_TYPE_LABELS[accountType];
}

export function getWalletAccountTypeTone(accountType: WalletAccountType): WalletAccountTypeTone {
  return ACCOUNT_TYPE_TONES[accountType];
}
