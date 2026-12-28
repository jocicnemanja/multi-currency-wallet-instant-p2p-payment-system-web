import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { isApiError } from '@repo/sdk';
import { useToast } from '@repo/ui';
import { useCreateTransaction, useUpdateTransaction } from '../api/transaction-mutations';
import type { Transaction } from '../model/transaction';
import {
  TRANSACTION_EDITOR_OPTIONS,
  createEmptyTransactionEditorValues,
  toEditorFieldErrors,
  transactionEditorMapper,
} from './transaction-editor-mapper';
import {
  transactionEditorSchema,
  type TransactionEditorValues,
} from './transaction-editor-schema';

type EditorState =
  | { readonly mode: 'closed' }
  | { readonly mode: 'create'; readonly idempotencyKey: string }
  | { readonly mode: 'edit'; readonly transaction: Transaction };

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function applyServerErrors(form: UseFormReturn<TransactionEditorValues>, error: unknown): void {
  const fieldErrors =
    isApiError(error) && error.fieldErrors ? toEditorFieldErrors(error.fieldErrors) : [];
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

  const form = useForm<TransactionEditorValues>({
    resolver: zodResolver(transactionEditorSchema),
    defaultValues: createEmptyTransactionEditorValues(todayIsoDate()),
  });
  const { errors, isDirty, isSubmitting } = form.formState;

  const close = () => {
    setDiscardConfirmOpen(false);
    setState({ mode: 'closed' });
  };

  const openCreate = () => {
    form.reset(createEmptyTransactionEditorValues(todayIsoDate()));
    setState({ mode: 'create', idempotencyKey: crypto.randomUUID() });
  };

  const openEdit = (transaction: Transaction) => {
    form.reset(transactionEditorMapper.toFormValues(transaction));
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
          input: transactionEditorMapper.toCreateInput(values),
          idempotencyKey: state.idempotencyKey,
        });
        showToast({ title: 'Transaction created', variant: 'success' });
      } else if (state.mode === 'edit') {
        await updateMutation.mutateAsync({
          id: state.transaction.id,
          input: transactionEditorMapper.toUpdateInput(values, state.transaction),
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
    options: TRANSACTION_EDITOR_OPTIONS,
    control: form.control,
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
