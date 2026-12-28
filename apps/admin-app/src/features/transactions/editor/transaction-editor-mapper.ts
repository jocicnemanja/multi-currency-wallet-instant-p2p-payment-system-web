import { SUPPORTED_CURRENCIES, formatMinorToMajorString, parseMajorToMinor } from '@repo/money';
import type { FieldErrorMap } from '@repo/sdk';
import type { SelectOption } from '@repo/ui';
import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_DIRECTIONS,
  type CreateTransactionInput,
  type Transaction,
  type UpdateTransactionInput,
} from '../model/transaction';
import {
  getTransactionCategoryLabel,
  getTransactionDirectionLabel,
} from '../model/transaction-display';
import type { TransactionEditorValues } from './transaction-editor-schema';

export type TransactionEditorOptions = Readonly<
  Record<'currency' | 'direction' | 'category', readonly SelectOption[]>
>;

function toOptions<T extends string>(
  values: readonly T[],
  getLabel: (value: T) => string,
): readonly SelectOption[] {
  return values.map((value) => ({ value, label: getLabel(value) }));
}

export const TRANSACTION_EDITOR_OPTIONS: TransactionEditorOptions = {
  direction: toOptions(TRANSACTION_DIRECTIONS, getTransactionDirectionLabel),
  category: toOptions(TRANSACTION_CATEGORIES, getTransactionCategoryLabel),
  currency: toOptions(SUPPORTED_CURRENCIES, (value) => value),
};

export function createEmptyTransactionEditorValues(today: string): TransactionEditorValues {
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

export const transactionEditorMapper = {
  toFormValues(transaction: Transaction): TransactionEditorValues {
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

  toCreateInput(values: TransactionEditorValues): CreateTransactionInput {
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
  toUpdateInput(values: TransactionEditorValues, original: Transaction): UpdateTransactionInput {
    const input = transactionEditorMapper.toCreateInput(values);
    const isSameDate = values.occurredAt === original.occurredAt.slice(0, 10);
    return isSameDate ? { ...input, occurredAt: original.occurredAt } : input;
  },
};

const FORM_FIELD_BY_WIRE_FIELD: Readonly<Record<string, keyof TransactionEditorValues>> = {
  description: 'description',
  counterparty_name: 'counterpartyName',
  amount_minor: 'amount',
  currency: 'currency',
  direction: 'direction',
  category: 'category',
  occurred_at: 'occurredAt',
};

export interface TransactionEditorFieldError {
  readonly field: keyof TransactionEditorValues;
  readonly message: string;
}

export function toEditorFieldErrors(fieldErrors: FieldErrorMap): TransactionEditorFieldError[] {
  return Object.entries(fieldErrors).flatMap(([wireField, messages]) => {
    const field = FORM_FIELD_BY_WIRE_FIELD[wireField];
    const message = messages[0];
    return field && message ? [{ field, message }] : [];
  });
}
