import { SUPPORTED_CURRENCIES, formatCurrency, type CurrencyCode } from '@repo/money';
import { formatLocalDate } from '@repo/platform';
import type { SelectOption, SortState, Tone } from '@repo/ui';
import {
  WALLET_ACCOUNT_TYPES,
  WALLET_STATUSES,
  type Wallet,
  type WalletCurrencySummary,
  type WalletFilterCriteria,
  type WalletFormatOptions,
  type WalletSortField,
} from '../model/wallet';
import {
  getWalletAccountTypeLabel,
  getWalletAccountTypeTone,
  getWalletStatusLabel,
  getWalletStatusTone,
} from '../model/wallet-display';
import { getAvailableWalletStatusAction } from '../model/wallet-policy';

export const DEFAULT_WALLET_PAGE_SIZE = 10;

export const DEFAULT_WALLET_SORT: SortState<WalletSortField> = {
  field: 'updatedAt',
  direction: 'desc',
};

export const DEFAULT_WALLET_FILTERS: WalletFilterCriteria = {
  status: '',
  accountType: '',
  currency: '',
};

export const ALLOWED_WALLET_FILTER_VALUES = {
  status: WALLET_STATUSES,
  accountType: WALLET_ACCOUNT_TYPES,
  currency: SUPPORTED_CURRENCIES,
} as const;

/** Pre-formatted row view-model strictly scoped to DataGrid columns. */
export interface WalletRowView {
  readonly id: string;
  readonly walletCode: string;
  readonly label: string;
  readonly ownerName: string;
  readonly accountTypeLabel: string;
  readonly accountTypeTone: Tone;
  readonly availableBalanceLabel: string;
  readonly reservedBalanceLabel: string;
  readonly statusLabel: string;
  readonly statusTone: Tone;
  readonly statusActionLabel: string | null;
  readonly statusActionRequiresConfirm: boolean;
  readonly updatedAtLabel: string;
}

export interface WalletSummaryView {
  readonly currency: CurrencyCode;
  readonly walletsLabel: string;
  readonly availableLabel: string;
  readonly reservedLabel: string;
  readonly totalLabel: string;
}

export type WalletFilterOptions = Readonly<
  Record<keyof WalletFilterCriteria, readonly SelectOption[]>
>;

export function toWalletRowView(
  wallet: Wallet,
  { locale, timeZone }: WalletFormatOptions,
): WalletRowView {
  const statusAction = getAvailableWalletStatusAction(wallet.status);
  return {
    id: wallet.id,
    walletCode: wallet.walletCode,
    label: wallet.label,
    ownerName: wallet.ownerName,
    accountTypeLabel: getWalletAccountTypeLabel(wallet.accountType),
    accountTypeTone: getWalletAccountTypeTone(wallet.accountType),
    availableBalanceLabel: formatCurrency(wallet.availableBalance, locale),
    reservedBalanceLabel: formatCurrency(wallet.reservedBalance, locale),
    statusLabel: getWalletStatusLabel(wallet.status),
    statusTone: getWalletStatusTone(wallet.status),
    statusActionLabel: statusAction?.label ?? null,
    statusActionRequiresConfirm: statusAction?.requiresConfirmation ?? false,
    updatedAtLabel: formatLocalDate(wallet.updatedAt, { locale, timeZone }),
  };
}

export function toWalletSummaryView(
  summary: WalletCurrencySummary,
  locale: string,
): WalletSummaryView {
  return {
    currency: summary.currency,
    walletsLabel: `Current page (${summary.walletCount} ${summary.walletCount === 1 ? 'wallet' : 'wallets'})`,
    availableLabel: formatCurrency(summary.available, locale),
    reservedLabel: formatCurrency(summary.reserved, locale),
    totalLabel: formatCurrency(summary.total, locale),
  };
}

function withAllOption<T extends string>(
  allLabel: string,
  values: readonly T[],
  getLabel: (value: T) => string,
): readonly SelectOption[] {
  return [
    { value: '', label: allLabel },
    ...values.map((value) => ({ value, label: getLabel(value) })),
  ];
}

const identity = (value: string) => value;

export const WALLET_FILTER_OPTIONS: WalletFilterOptions = {
  status: withAllOption('All statuses', WALLET_STATUSES, getWalletStatusLabel),
  accountType: withAllOption('All types', WALLET_ACCOUNT_TYPES, getWalletAccountTypeLabel),
  currency: withAllOption('All currencies', SUPPORTED_CURRENCIES, identity),
};
