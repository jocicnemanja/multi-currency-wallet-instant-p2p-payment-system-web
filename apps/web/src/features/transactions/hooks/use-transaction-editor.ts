import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { isApiError } from '@repo/api-client';
import { useToast } from '@repo/ui';
import {
  createEmptyTransactionFormValues,
  toFormFieldErrors,
  transactionFormMapper,
} from '../mappers/transaction-form.mapper';
import { TRANSACTION_FORM_OPTIONS } from '../mappers/transaction-view.mapper';
import {
  transactionFormSchema,
  type TransactionFormValues,
} from '../schemas/transaction-form.schema';
import type { Transaction } from '../types/transaction.types';
import { useCreateTransaction, useUpdateTransaction } from './use-transaction-mutations';

type EditorState =
  | { readonly mode: 'closed' }
  | { readonly mode: 'create'; readonly idempotencyKey: string }
  | { readonly mode: 'edit'; readonly transaction: Transaction };

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function applyServerErrors(form: UseFormReturn<TransactionFormValues>, error: unknown): void {
  const fieldErrors =
    isApiError(error) && error.fieldErrors ? toFormFieldErrors(error.fieldErrors) : [];
  if (fieldErrors.length > 0) {
    for (const { field, message } of fieldErrors) {
      form.setError(field, { type: 'server', message });
    }
    return;
  }
  form.setError('root.serverError', {
    type: 'server',
    message: error instanceof Error ? error.message : 'Unable to save transaction',
  });
}

export function useTransactionEditor() {
  const { showToast } = useToast();
  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const [state, setState] = useState<EditorState>({ mode: 'closed' });
  const [isDiscardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: createEmptyTransactionFormValues(todayIsoDate()),
  });
  const { errors, isDirty, isSubmitting } = form.formState;

  const close = () => {
    setDiscardConfirmOpen(false);
    setState({ mode: 'closed' });
  };

  const openCreate = () => {
    form.reset(createEmptyTransactionFormValues(todayIsoDate()));
    setState({ mode: 'create', idempotencyKey: crypto.randomUUID() });
  };

  const openEdit = (transaction: Transaction) => {
    form.reset(transactionFormMapper.toFormValues(transaction));
    setState({ mode: 'edit', transaction });
  };

  const requestClose = () => {
    if (isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    close();
  };

  const submit = form.handleSubmit(async (values) => {
    try {
      if (state.mode === 'create') {
        await createMutation.mutateAsync({
          input: transactionFormMapper.toCreateInput(values),
          idempotencyKey: state.idempotencyKey,
        });
        showToast({ title: 'Transaction created', variant: 'success' });
      } else if (state.mode === 'edit') {
        await updateMutation.mutateAsync({
          id: state.transaction.id,
          input: transactionFormMapper.toUpdateInput(values, state.transaction),
        });
        showToast({ title: 'Transaction updated', variant: 'success' });
      }
      close();
    } catch (error) {
      applyServerErrors(form, error);
    }
  });

  return {
    isOpen: state.mode !== 'closed',
    title: state.mode === 'edit' ? 'Edit transaction' : 'Add transaction',
    options: TRANSACTION_FORM_OPTIONS,
    register: form.register,
    errors,
    isSubmitting,
    submit,
    requestClose,
    openCreate,
    openEdit,
    discardConfirm: {
      isOpen: isDiscardConfirmOpen,
      onConfirm: close,
      onCancel: () => setDiscardConfirmOpen(false),
    },
  };
}
