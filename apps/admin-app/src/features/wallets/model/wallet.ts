import type { CurrencyCode, Money } from '@repo/money';
import type { IsoTimestampString } from '@repo/platform';
import type { PageRequest } from '@repo/sdk';

export const WALLET_STATUSES = ['ACTIVE', 'FROZEN', 'CLOSED'] as const;
export type WalletStatus = (typeof WALLET_STATUSES)[number];

export const WALLET_ACCOUNT_TYPES = ['CUSTOMER', 'MERCHANT', 'TREASURY', 'ESCROW'] as const;
export type WalletAccountType = (typeof WALLET_ACCOUNT_TYPES)[number];

export const WALLET_SORT_FIELDS = [
  'walletCode',
  'ownerName',
  'accountType',
  'availableBalanceMinor',
  'reservedBalanceMinor',
  'status',
  'updatedAt',
] as const;
export type WalletSortField = (typeof WALLET_SORT_FIELDS)[number];

export interface Wallet {
  readonly id: string;
  readonly walletCode: string;
  readonly label: string;
  readonly ownerId: string;
  readonly ownerName: string;
  readonly accountType: WalletAccountType;
  readonly availableBalance: Money;
  readonly reservedBalance: Money;
  readonly dailyLimit: Money;
  readonly status: WalletStatus;
  readonly createdAt: IsoTimestampString;
  readonly updatedAt: IsoTimestampString;
}

export interface WalletStatusAction {
  readonly label: string;
  readonly nextStatus: WalletStatus;
  readonly requiresConfirmation: boolean;
}

export interface CreateWalletInput {
  readonly label: string;
  readonly ownerId: string;
  readonly ownerName: string;
  readonly accountType: WalletAccountType;
  readonly dailyLimit: Money;
}

export interface UpdateWalletInput {
  readonly label?: string;
  readonly ownerName?: string;
  readonly accountType?: WalletAccountType;
  readonly dailyLimit?: Money;
}

export type WalletFilterCriteria = {
  readonly status: WalletStatus | '';
  readonly accountType: WalletAccountType | '';
  readonly currency: CurrencyCode | '';
};

export interface WalletListQuery extends PageRequest {
  readonly search?: string;
  readonly status?: WalletStatus;
  readonly accountType?: WalletAccountType;
  readonly currency?: CurrencyCode;
}

export type WalletExportQuery = Omit<WalletListQuery, 'page' | 'size'>;

export interface WalletCurrencySummary {
  readonly currency: CurrencyCode;
  readonly available: Money;
  readonly reserved: Money;
  readonly total: Money;
  readonly walletCount: number;
  readonly activeCount: number;
  readonly frozenCount: number;
}

export interface WalletFormatOptions {
  readonly locale: string;
  readonly timeZone: string;
}
