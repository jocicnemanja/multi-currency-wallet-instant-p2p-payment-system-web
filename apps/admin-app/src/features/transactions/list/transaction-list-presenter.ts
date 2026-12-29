import { SUPPORTED_CURRENCIES, formatCurrency, type CurrencyCode } from '@repo/money';
import { formatLocalDate } from '@repo/platform';
import type { SelectOption, SortState, Tone } from '@repo/ui';
import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_DIRECTIONS,
  TRANSACTION_STATUSES,
  type CurrencyTotals,
  type Transaction,
  type TransactionFilterCriteria,
  type TransactionFormatOptions,
  type TransactionSortField,
} from '../model/transaction';
import {
  getTransactionCategoryLabel,
  getTransactionDirectionLabel,
  getTransactionStatusLabel,
  getTransactionStatusTone,
} from '../model/transaction-display';
import { getAvailableStatusAction } from '../model/transaction-policy';

export const DEFAULT_TRANSACTION_PAGE_SIZE = 10;

export const DEFAULT_TRANSACTION_SORT: SortState<TransactionSortField> = {
  field: 'occurredAt',
  direction: 'desc',
};

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilterCriteria = {
  status: '',
  direction: '',
  category: '',
  currency: '',
};

export const ALLOWED_TRANSACTION_FILTER_VALUES = {
  status: TRANSACTION_STATUSES,
  direction: TRANSACTION_DIRECTIONS,
  category: TRANSACTION_CATEGORIES,
  currency: SUPPORTED_CURRENCIES,
} as const;

/** Pre-formatted row view-model strictly scoped to DataGrid columns. */
export interface TransactionRowView {
  readonly id: string;
  readonly referenceCode: string;
  readonly description: string;
  readonly counterparty: string;
  readonly categoryLabel: string;
  readonly statusLabel: string;
  readonly statusTone: Tone;
  /** Label of the next allowed status transition, or null when the status is final. */
  readonly statusActionLabel: string | null;
  readonly dateLabel: string;
  readonly signedAmountLabel: string;
  readonly amountTone: Extract<Tone, 'success' | 'danger'>;
}

export interface TransactionSummaryView {
  readonly currency: CurrencyCode;
  readonly rowsLabel: string;
  readonly inflowLabel: string;
  readonly outflowLabel: string;
  readonly netLabel: string;
}

export type TransactionFilterOptions = Readonly<
  Record<keyof TransactionFilterCriteria, readonly SelectOption[]>
>;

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
    statusActionLabel: getAvailableStatusAction(transaction.status)?.label ?? null,
    dateLabel: formatLocalDate(transaction.occurredAt, { locale, timeZone }),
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

const identity = (value: string) => value;

export const TRANSACTION_FILTER_OPTIONS: TransactionFilterOptions = {
  status: withAllOption('All statuses', TRANSACTION_STATUSES, getTransactionStatusLabel),
  direction: withAllOption('All directions', TRANSACTION_DIRECTIONS, getTransactionDirectionLabel),
  category: withAllOption('All categories', TRANSACTION_CATEGORIES, getTransactionCategoryLabel),
  currency: withAllOption('All currencies', SUPPORTED_CURRENCIES, identity),
};
