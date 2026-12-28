import { formatCurrency } from '@repo/money';
import { formatLocalDate } from '@repo/platform';
import type { Tone } from '@repo/ui';
import type { Transaction, TransactionFormatOptions } from '../model/transaction';
import {
  getTransactionCategoryLabel,
  getTransactionDirectionLabel,
  getTransactionStatusLabel,
  getTransactionStatusTone,
} from '../model/transaction-display';
import { getAvailableStatusAction } from '../model/transaction-policy';

/** Pre-formatted view-model strictly scoped to the detail inspection drawer. */
export interface TransactionDetailView {
  readonly id: string;
  readonly referenceCode: string;
  readonly description: string;
  readonly counterparty: string;
  readonly directionLabel: string;
  readonly amountLabel: string;
  readonly statusLabel: string;
  readonly statusTone: Tone;
  readonly statusActionLabel: string | null;
  readonly categoryLabel: string;
  readonly occurredAtLabel: string;
  readonly recordedAtLabel: string;
}

export function toTransactionDetailView(
  transaction: Transaction,
  { locale, timeZone }: TransactionFormatOptions,
): TransactionDetailView {
  return {
    id: transaction.id,
    referenceCode: transaction.referenceCode,
    description: transaction.description,
    counterparty: transaction.counterpartyName ?? '—',
    directionLabel: getTransactionDirectionLabel(transaction.direction),
    amountLabel: formatCurrency(transaction.amount, locale),
    statusLabel: getTransactionStatusLabel(transaction.status),
    statusTone: getTransactionStatusTone(transaction.status),
    statusActionLabel: getAvailableStatusAction(transaction.status)?.label ?? null,
    categoryLabel: getTransactionCategoryLabel(transaction.category),
    occurredAtLabel: formatLocalDate(transaction.occurredAt, { locale, timeZone }),
    recordedAtLabel: formatLocalDate(transaction.createdAt, { locale, timeZone }),
  };
}
