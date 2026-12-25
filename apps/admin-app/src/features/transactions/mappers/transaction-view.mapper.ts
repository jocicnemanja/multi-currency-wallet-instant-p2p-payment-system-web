import type { SelectOption } from '@repo/types';
import { SUPPORTED_CURRENCIES, formatCurrency, formatLocalDate } from '@repo/utils';
import {
  getAvailableStatusAction,
  getTransactionCategoryLabel,
  getTransactionDirectionLabel,
  getTransactionStatusLabel,
  getTransactionStatusTone,
} from '../domain/transaction.rules';
import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_DIRECTIONS,
  TRANSACTION_STATUSES,
  type CurrencyTotals,
  type Transaction,
  type TransactionFilterOptions,
  type TransactionFormOptions,
  type TransactionFormatOptions,
  type TransactionRowView,
  type TransactionSummaryView,
} from '../types/transaction.types';

export function toTransactionRowView(
  transaction: Transaction,
  { locale, timeZone }: TransactionFormatOptions,
): TransactionRowView {
  const isCredit = transaction.direction === 'CREDIT';
  const amountLabel = formatCurrency(transaction.amount, locale);
  return {
    id: transaction.id,
    referenceCode: transaction.referenceCode,
    description: transaction.description,
    counterparty: transaction.counterpartyName ?? '—',
    categoryLabel: getTransactionCategoryLabel(transaction.category),
    statusLabel: getTransactionStatusLabel(transaction.status),
    statusTone: getTransactionStatusTone(transaction.status),
    directionLabel: getTransactionDirectionLabel(transaction.direction),
    statusActionLabel: getAvailableStatusAction(transaction.status)?.label ?? null,
    dateLabel: formatLocalDate(transaction.occurredAt, { locale, timeZone }),
    recordedLabel: formatLocalDate(transaction.createdAt, { locale, timeZone }),
    amountLabel,
    signedAmountLabel: `${isCredit ? '+' : '−'}${amountLabel}`,
    amountTone: isCredit ? 'success' : 'danger',
  };
}

export function toTransactionSummaryView(
  totals: CurrencyTotals,
  locale: string,
): TransactionSummaryView {
  return {
    currency: totals.currency,
    rowsLabel: `Current page (${totals.count} ${totals.count === 1 ? 'row' : 'rows'})`,
    inflowLabel: formatCurrency(totals.inflow, locale),
    outflowLabel: formatCurrency(totals.outflow, locale),
    netLabel: formatCurrency(totals.net, locale),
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

function toOptions<T extends string>(
  values: readonly T[],
  getLabel: (value: T) => string,
): readonly SelectOption[] {
  return values.map((value) => ({ value, label: getLabel(value) }));
}

const identity = (value: string) => value;

export const TRANSACTION_FILTER_OPTIONS: TransactionFilterOptions = {
  status: withAllOption('All statuses', TRANSACTION_STATUSES, getTransactionStatusLabel),
  direction: withAllOption('All directions', TRANSACTION_DIRECTIONS, getTransactionDirectionLabel),
  category: withAllOption('All categories', TRANSACTION_CATEGORIES, getTransactionCategoryLabel),
  currency: withAllOption('All currencies', SUPPORTED_CURRENCIES, identity),
};

export const TRANSACTION_FORM_OPTIONS: TransactionFormOptions = {
  direction: toOptions(TRANSACTION_DIRECTIONS, getTransactionDirectionLabel),
  category: toOptions(TRANSACTION_CATEGORIES, getTransactionCategoryLabel),
  currency: toOptions(SUPPORTED_CURRENCIES, identity),
};
