import type { FieldErrorMap } from '@repo/types';
import { formatMinorToMajorString, parseMajorToMinor } from '@repo/utils';
import type { TransactionFormValues } from '../schemas/transaction-form.schema';
import type {
  CreateTransactionInput,
  Transaction,
  UpdateTransactionInput,
} from '../types/transaction.types';

export function createEmptyTransactionFormValues(today: string): TransactionFormValues {
  return {
    description: '',
    counterpartyName: '',
    amount: '',
    currency: 'USD',
    direction: 'DEBIT',
    category: 'INVOICE',
    occurredAt: today,
  };
}

export const transactionFormMapper = {
  toFormValues(transaction: Transaction): TransactionFormValues {
    return {
      description: transaction.description,
      counterpartyName: transaction.counterpartyName ?? '',
      amount: formatMinorToMajorString(transaction.amount),
      currency: transaction.amount.currency,
      direction: transaction.direction,
      category: transaction.category,
      occurredAt: transaction.occurredAt.slice(0, 10),
    };
  },

  toCreateInput(values: TransactionFormValues): CreateTransactionInput {
    return {
      description: values.description.trim(),
      counterpartyName: values.counterpartyName.trim() || null,
      amount: parseMajorToMinor(values.amount, values.currency),
      direction: values.direction,
      category: values.category,
      occurredAt: values.occurredAt,
    };
  },

  /** The form edits only the date, so an unchanged date keeps the original time of day. */
  toUpdateInput(values: TransactionFormValues, original: Transaction): UpdateTransactionInput {
    const input = transactionFormMapper.toCreateInput(values);
    const isSameDate = values.occurredAt === original.occurredAt.slice(0, 10);
    return isSameDate ? { ...input, occurredAt: original.occurredAt } : input;
  },
};

const FORM_FIELD_BY_WIRE_FIELD: Readonly<Record<string, keyof TransactionFormValues>> = {
  description: 'description',
  counterparty_name: 'counterpartyName',
  amount_minor: 'amount',
  currency: 'currency',
  direction: 'direction',
  category: 'category',
  occurred_at: 'occurredAt',
};

export interface TransactionFormFieldError {
  readonly field: keyof TransactionFormValues;
  readonly message: string;
}

export function toFormFieldErrors(fieldErrors: FieldErrorMap): TransactionFormFieldError[] {
  return Object.entries(fieldErrors).flatMap(([wireField, messages]) => {
    const field = FORM_FIELD_BY_WIRE_FIELD[wireField];
    const message = messages[0];
    return field && message ? [{ field, message }] : [];
  });
}
