import { formatCurrency } from '@repo/money';
import { formatLocalDate } from '@repo/platform';
import type { Tone } from '@repo/ui';
import type { Wallet, WalletFormatOptions, WalletStatus } from '../model/wallet';
import {
  getWalletAccountTypeLabel,
  getWalletAccountTypeTone,
  getWalletStatusLabel,
  getWalletStatusTone,
} from '../model/wallet-display';
import {
  canCloseWallet,
  canEditWallet,
  getAvailableWalletStatusAction,
  getCloseWalletBlockerReason,
  getWalletTotalBalance,
} from '../model/wallet-policy';

/** Pre-formatted view-model strictly scoped to the wallet detail inspection drawer. */
export interface WalletDetailView {
  readonly id: string;
  readonly walletCode: string;
  readonly label: string;
  readonly ownerId: string;
  readonly ownerName: string;
  readonly accountTypeLabel: string;
  readonly accountTypeTone: Tone;
  readonly currency: string;
  readonly availableBalanceLabel: string;
  readonly reservedBalanceLabel: string;
  readonly totalBalanceLabel: string;
  readonly dailyLimitLabel: string;
  readonly status: WalletStatus;
  readonly statusLabel: string;
  readonly statusTone: Tone;
  readonly statusActionLabel: string | null;
  readonly statusActionRequiresConfirm: boolean;
  readonly canEdit: boolean;
  readonly canClose: boolean;
  readonly closeBlockerReason: string | null;
  readonly createdAtLabel: string;
  readonly updatedAtLabel: string;
}

export function toWalletDetailView(
  wallet: Wallet,
  { locale, timeZone }: WalletFormatOptions,
): WalletDetailView {
  const statusAction = getAvailableWalletStatusAction(wallet.status);
  const totalBalance = getWalletTotalBalance(wallet);
  return {
    id: wallet.id,
    walletCode: wallet.walletCode,
    label: wallet.label,
    ownerId: wallet.ownerId,
    ownerName: wallet.ownerName,
    accountTypeLabel: getWalletAccountTypeLabel(wallet.accountType),
    accountTypeTone: getWalletAccountTypeTone(wallet.accountType),
    currency: wallet.availableBalance.currency,
    availableBalanceLabel: formatCurrency(wallet.availableBalance, locale),
    reservedBalanceLabel: formatCurrency(wallet.reservedBalance, locale),
    totalBalanceLabel: formatCurrency(totalBalance, locale),
    dailyLimitLabel: formatCurrency(wallet.dailyLimit, locale),
    status: wallet.status,
    statusLabel: getWalletStatusLabel(wallet.status),
    statusTone: getWalletStatusTone(wallet.status),
    statusActionLabel: statusAction?.label ?? null,
    statusActionRequiresConfirm: statusAction?.requiresConfirmation ?? false,
    canEdit: canEditWallet(wallet),
    canClose: canCloseWallet(wallet),
    closeBlockerReason: getCloseWalletBlockerReason(wallet),
    createdAtLabel: formatLocalDate(wallet.createdAt, { locale, timeZone }),
    updatedAtLabel: formatLocalDate(wallet.updatedAt, { locale, timeZone }),
  };
}
