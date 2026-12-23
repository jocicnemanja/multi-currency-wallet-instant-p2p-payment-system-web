import { useCallback, useMemo, useState } from 'react';
import { selectEntityById, type NormalizedCollection } from '@repo/utils';
import { useDisclosure, useToast } from '@repo/ui';
import {
  toCreateTransactionRequest,
  toTransactionFormValues,
  toUpdateTransactionRequest,
} from '../mappers/transaction.normalizer';
import type { TransactionFormValues } from '../schemas/transaction-form.schema';
import type { Transaction } from '../types/transaction.model';
import {
  useCreateTransactionMutation,
  useDeleteTransactionMutation,
  useUpdateTransactionMutation,
} from './use-transaction-mutations';

export interface UseTransactionActionsResult {
  readonly isCreateOpen: boolean;
  readonly isCreating: boolean;
  readonly isEditOpen: boolean;
  readonly isUpdating: boolean;
  readonly editDefaultValues: Partial<TransactionFormValues> | undefined;
  readonly isDetailsOpen: boolean;
  readonly activeTransaction: Transaction | undefined;
  openCreate(): void;
  closeCreate(): void;
  openEdit(transaction: Transaction): void;
  closeEdit(): void;
  openDetails(id: string): void;
  closeDetails(): void;
  submitCreate(values: TransactionFormValues): Promise<void>;
  submitEdit(values: TransactionFormValues): Promise<void>;
  deleteTransaction(id: string): void;
}

export function useTransactionActions(
  collection: NormalizedCollection<Transaction> | undefined,
): UseTransactionActionsResult {
  const { showToast } = useToast();
  const createMutation = useCreateTransactionMutation();
  const updateMutation = useUpdateTransactionMutation();
  const deleteMutation = useDeleteTransactionMutation();

  const createModal = useDisclosure(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [activeTransactionId, setActiveTransactionId] = useState<string | null>(null);

  const editDefaultValues = useMemo(
    () => (editingTransaction ? toTransactionFormValues(editingTransaction) : undefined),
    [editingTransaction],
  );

  const activeTransaction = collection
    ? selectEntityById(collection, activeTransactionId)
    : undefined;

  const openEdit = useCallback((transaction: Transaction) => {
    setActiveTransactionId(null);
    setEditingTransaction(transaction);
  }, []);

  const closeEdit = useCallback(() => {
    setEditingTransaction(null);
  }, []);

  const openDetails = useCallback((id: string) => {
    setActiveTransactionId(id);
  }, []);

  const closeDetails = useCallback(() => {
    setActiveTransactionId(null);
  }, []);

  const submitCreate = useCallback(
    async (values: TransactionFormValues) => {
      await createMutation.mutateAsync({
        request: toCreateTransactionRequest(values),
        idempotencyKey: crypto.randomUUID(),
      });
      createModal.close();
      showToast({ title: 'Transaction created', variant: 'success' });
    },
    [createModal, createMutation, showToast],
  );

  const submitEdit = useCallback(
    async (values: TransactionFormValues) => {
      if (!editingTransaction) {
        return;
      }
      await updateMutation.mutateAsync({
        id: editingTransaction.id,
        request: toUpdateTransactionRequest(values),
      });
      setEditingTransaction(null);
      showToast({ title: 'Transaction updated', variant: 'success' });
    },
    [editingTransaction, showToast, updateMutation],
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      deleteMutation.mutate(id, {
        onSuccess: () => {
          setActiveTransactionId(null);
          showToast({ title: 'Transaction deleted', variant: 'info' });
        },
        onError: () => {
          showToast({ title: 'Failed to delete transaction', variant: 'danger' });
        },
      });
    },
    [deleteMutation, showToast],
  );

  return {
    isCreateOpen: createModal.isOpen,
    isCreating: createMutation.isPending,
    isEditOpen: Boolean(editingTransaction),
    isUpdating: updateMutation.isPending,
    editDefaultValues,
    isDetailsOpen: Boolean(activeTransactionId),
    activeTransaction,
    openCreate: createModal.open,
    closeCreate: createModal.close,
    openEdit,
    closeEdit,
    openDetails,
    closeDetails,
    submitCreate,
    submitEdit,
    deleteTransaction,
  };
}
