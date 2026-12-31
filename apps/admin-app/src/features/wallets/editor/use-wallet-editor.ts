import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { isApiError } from '@repo/sdk';
import { useToast } from '@repo/ui';
import { useCreateWallet, useUpdateWallet } from '../api/wallet-mutations';
import type { Wallet } from '../model/wallet';
import {
  WALLET_EDITOR_OPTIONS,
  createEmptyWalletEditorValues,
  toWalletEditorFieldErrors,
  walletEditorMapper,
} from './wallet-editor-mapper';
import { walletEditorSchema, type WalletEditorValues } from './wallet-editor-schema';

type EditorState =
  | { readonly mode: 'closed' }
  | { readonly mode: 'create'; readonly idempotencyKey: string }
  | { readonly mode: 'edit'; readonly wallet: Wallet };

function applyServerErrors(form: UseFormReturn<WalletEditorValues>, error: unknown): void {
  const fieldErrors =
    isApiError(error) && error.fieldErrors ? toWalletEditorFieldErrors(error.fieldErrors) : [];
  if (fieldErrors.length > 0) {
    for (const { field, message } of fieldErrors) {
      form.setError(field, { type: 'server', message });
    }
    return;
  }
  form.setError('root.serverError', {
    type: 'server',
    message: error instanceof Error ? error.message : 'Unable to save wallet',
  });
}

export function useWalletEditor() {
  const { showToast } = useToast();
  const createMutation = useCreateWallet();
  const updateMutation = useUpdateWallet();
  const inFlightRef = useRef(false);

  const [state, setState] = useState<EditorState>({ mode: 'closed' });
  const [isDiscardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const form = useForm<WalletEditorValues>({
    resolver: zodResolver(walletEditorSchema),
    defaultValues: createEmptyWalletEditorValues(),
  });
  const { errors, isDirty, isSubmitting } = form.formState;

  const isBusy = isSubmitting || createMutation.isPending || updateMutation.isPending;

  const close = () => {
    setDiscardConfirmOpen(false);
    setState({ mode: 'closed' });
  };

  const openCreate = () => {
    form.reset(createEmptyWalletEditorValues());
    setState({ mode: 'create', idempotencyKey: crypto.randomUUID() });
  };

  const openEdit = (wallet: Wallet) => {
    form.reset(walletEditorMapper.toFormValues(wallet));
    setState({ mode: 'edit', wallet });
  };

  const requestClose = () => {
    if (inFlightRef.current || isBusy) {
      return;
    }
    if (isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    close();
  };

  const submit = form.handleSubmit(async (values) => {
    if (inFlightRef.current || createMutation.isPending || updateMutation.isPending) {
      return;
    }
    inFlightRef.current = true;
    try {
      if (state.mode === 'create') {
        await createMutation.mutateAsync({
          input: walletEditorMapper.toCreateInput(values),
          idempotencyKey: state.idempotencyKey,
        });
        showToast({ title: 'Wallet created', variant: 'success' });
      } else if (state.mode === 'edit') {
        await updateMutation.mutateAsync({
          id: state.wallet.id,
          input: walletEditorMapper.toUpdateInput(values, state.wallet),
        });
        showToast({ title: 'Wallet updated', variant: 'success' });
      }
      close();
    } catch (error) {
      // Rotate idempotencyKey only on definitive non-retryable 4xx errors so edits don't collide.
      // Preserve it across transient/network errors so manual retries safely deduplicate.
      if (state.mode === 'create' && isApiError(error) && !error.isRetryable) {
        setState({ mode: 'create', idempotencyKey: crypto.randomUUID() });
      }
      applyServerErrors(form, error);
    } finally {
      inFlightRef.current = false;
    }
  });

  const isEditMode = state.mode === 'edit';

  return {
    isOpen: state.mode !== 'closed',
    isEditMode,
    title: isEditMode ? 'Edit wallet' : 'Create wallet',
    submitLabel: isEditMode ? 'Save wallet' : 'Create wallet',
    options: WALLET_EDITOR_OPTIONS,
    control: form.control,
    register: form.register,
    errors,
    isSubmitting: isBusy,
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
