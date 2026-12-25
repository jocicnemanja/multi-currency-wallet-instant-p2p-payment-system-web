import type {
  CurrencyCode,
  IsoDateString,
  IsoTimestampString,
  Money,
  PageRequest,
  SelectOption,
  Tone,
} from '@repo/types';

export const TRANSACTION_STATUSES = ['PENDING', 'POSTED', 'FAILED', 'REVERSED'] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const TRANSACTION_DIRECTIONS = ['CREDIT', 'DEBIT'] as const;
export type TransactionDirection = (typeof TRANSACTION_DIRECTIONS)[number];

export const TRANSACTION_CATEGORIES = [
  'INVOICE',
  'SETTLEMENT',
  'PAYROLL',
  'SUBSCRIPTION',
  'INFRASTRUCTURE',
  'REFUND',
] as const;
export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];

export const TRANSACTION_SORT_FIELDS = [
  'referenceCode',
  'description',
  'counterpartyName',
  'category',
  'amountMinor',
  'status',
  'occurredAt',
] as const;
export type TransactionSortField = (typeof TRANSACTION_SORT_FIELDS)[number];

export interface Transaction {
  readonly id: string;
  readonly referenceCode: string;
  readonly description: string;
  readonly counterpartyName: string | null;
  readonly amount: Money;
  readonly status: TransactionStatus;
  readonly direction: TransactionDirection;
  readonly category: TransactionCategory;
  readonly occurredAt: IsoTimestampString;
  readonly createdAt: IsoTimestampString;
}

export interface TransactionStatusAction {
  readonly label: string;
  readonly nextStatus: TransactionStatus;
}

export interface CreateTransactionInput {
  readonly description: string;
  readonly counterpartyName: string | null;
  readonly amount: Money;
  readonly direction: TransactionDirection;
  readonly category: TransactionCategory;
  readonly occurredAt: IsoDateString;
}

export type UpdateTransactionInput = Partial<CreateTransactionInput>;

export type TransactionFilters = {
  readonly status: TransactionStatus | '';
  readonly direction: TransactionDirection | '';
  readonly category: TransactionCategory | '';
  readonly currency: CurrencyCode | '';
};

export interface TransactionListQuery extends PageRequest {
  readonly search?: string;
  readonly status?: TransactionStatus;
  readonly direction?: TransactionDirection;
  readonly category?: TransactionCategory;
  readonly currency?: CurrencyCode;
}

export interface CurrencyTotals {
  readonly currency: CurrencyCode;
  readonly inflow: Money;
  readonly outflow: Money;
  readonly net: Money;
  readonly count: number;
}

/** View models are pre-formatted; components render them as-is. */
export interface TransactionRowView {
  readonly id: string;
  readonly referenceCode: string;
  readonly description: string;
  readonly counterparty: string;
  readonly categoryLabel: string;
  readonly statusLabel: string;
  readonly statusTone: Tone;
  readonly directionLabel: string;
  /** Label of the next allowed status transition, or null when the status is final. */
  readonly statusActionLabel: string | null;
  readonly dateLabel: string;
  readonly recordedLabel: string;
  readonly amountLabel: string;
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
  Record<keyof TransactionFilters, readonly SelectOption[]>
>;

export type TransactionFormOptions = Readonly<
  Record<'currency' | 'direction' | 'category', readonly SelectOption[]>
>;

export interface TransactionFormatOptions {
  readonly locale: string;
  readonly timeZone: string;
}
