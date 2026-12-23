import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useMemo } from 'react';
import { useForm, type Path } from 'react-hook-form';
import { isApiError } from '@repo/api-client';
import {
  TRANSACTION_FORM_SCHEMA,
  type TransactionFormValues,
} from '../schemas/transaction-form.schema';

const FORM_FIELD_NAMES: ReadonlySet<string> = new Set([
  'description',
  'counterpartyName',
  'amount',
  'currency',
  'direction',
  'category',
  'occurredAt',
]);

function createInitialValues(
  defaultValues?: Partial<TransactionFormValues>,
): TransactionFormValues {
  return {
    description: defaultValues?.description ?? '',
    counterpartyName: defaultValues?.counterpartyName ?? '',
    amount: defaultValues?.amount ?? '',
    currency: defaultValues?.currency ?? 'USD',
    direction: defaultValues?.direction ?? 'debit',
    category: defaultValues?.category ?? '',
    occurredAt: defaultValues?.occurredAt ?? new Date().toISOString().slice(0, 10),
  };
}

export interface UseTransactionFormOptions {
  readonly defaultValues?: Partial<TransactionFormValues>;
  readonly onSubmit: (values: TransactionFormValues) => Promise<void>;
}

export function useTransactionForm({ defaultValues, onSubmit }: UseTransactionFormOptions) {
  const initialValues = useMemo(() => createInitialValues(defaultValues), [defaultValues]);

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(TRANSACTION_FORM_SCHEMA),
    defaultValues: initialValues,
    values: defaultValues ? initialValues : undefined,
  });

  const { isDirty } = form.formState;

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      form.reset();
    } catch (error) {
      if (isApiError(error) && error.fieldErrors) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          const message = messages[0];
          if (message && FORM_FIELD_NAMES.has(field)) {
            form.setError(field as Path<TransactionFormValues>, {
              type: 'server',
              message,
            });
          }
        }
        return;
      }
      form.setError('root.serverError', {
        type: 'server',
        message: error instanceof Error ? error.message : 'Unable to save transaction',
      });
    }
  });

  const canDiscard = useCallback(() => {
    if (!isDirty) {
      return true;
    }
    return window.confirm('Discard unsaved changes?');
  }, [isDirty]);

  return {
    form,
    handleSubmit,
    canDiscard,
  };
}
