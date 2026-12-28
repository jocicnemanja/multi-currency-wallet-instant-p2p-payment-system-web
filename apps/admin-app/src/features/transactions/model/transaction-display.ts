import type { Tone } from '@repo/types';
import type {
  TransactionCategory,
  TransactionDirection,
  TransactionStatus,
} from './transaction';

const STATUS_LABELS: Record<TransactionStatus, string> = {
  PENDING: 'Pending',
  POSTED: 'Posted',
  FAILED: 'Failed',
  REVERSED: 'Reversed',
};

const STATUS_TONES: Record<TransactionStatus, Tone> = {
  PENDING: 'warning',
  POSTED: 'success',
  FAILED: 'danger',
  REVERSED: 'neutral',
};

const DIRECTION_LABELS: Record<TransactionDirection, string> = {
  CREDIT: 'Credit (inflow)',
  DEBIT: 'Debit (outflow)',
};

const CATEGORY_LABELS: Record<TransactionCategory, string> = {
  INVOICE: 'Invoice',
  SETTLEMENT: 'Settlement',
  PAYROLL: 'Payroll',
  SUBSCRIPTION: 'Subscription',
  INFRASTRUCTURE: 'Infrastructure',
  REFUND: 'Refund',
};

export function getTransactionStatusLabel(status: TransactionStatus): string {
  return STATUS_LABELS[status];
}

export function getTransactionStatusTone(status: TransactionStatus): Tone {
  return STATUS_TONES[status];
}

export function getTransactionDirectionLabel(direction: TransactionDirection): string {
  return DIRECTION_LABELS[direction];
}

export function getTransactionCategoryLabel(category: TransactionCategory): string {
  return CATEGORY_LABELS[category];
}
