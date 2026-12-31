import { formatMinorToMajorString } from '@repo/money';
import { serializeCsv } from '@repo/platform';
import type { Wallet } from '../model/wallet';
import { getWalletTotalBalance } from '../model/wallet-policy';

const CSV_HEADER = [
  'id',
  'walletCode',
  'label',
  'ownerId',
  'ownerName',
  'accountType',
  'currency',
  'availableBalance',
  'reservedBalance',
  'totalBalance',
  'dailyLimit',
  'status',
  'updatedAt',
] as const;

export interface WalletsCsvFilenameOptions {
  readonly filtered?: boolean;
  readonly now?: Date;
}

export function buildWalletsCsvFilename({
  filtered = false,
  now = new Date(),
}: WalletsCsvFilenameOptions = {}): string {
  const suffix = filtered ? 'filtered-' : '';
  return `wallets-${suffix}${now.toISOString().slice(0, 10)}.csv`;
}

export function formatWalletsCsv(wallets: readonly Wallet[]): string {
  const rows = wallets.map((wallet) => [
    wallet.id,
    wallet.walletCode,
    wallet.label,
    wallet.ownerId,
    wallet.ownerName,
    wallet.accountType,
    wallet.availableBalance.currency,
    formatMinorToMajorString(wallet.availableBalance),
    formatMinorToMajorString(wallet.reservedBalance),
    formatMinorToMajorString(getWalletTotalBalance(wallet)),
    formatMinorToMajorString(wallet.dailyLimit),
    wallet.status,
    wallet.updatedAt,
  ]);
  return serializeCsv(CSV_HEADER, rows);
}
