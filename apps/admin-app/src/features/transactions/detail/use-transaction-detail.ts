import { useMemo, useState } from 'react';
import { useToast } from '@repo/ui';
import { useDeleteTransaction, useUpdateTransactionStatus } from '../api/transaction-mutations';
import { useTransactionDetail as useTransactionDetailQuery } from '../api/transaction-queries';
import type { Transaction, TransactionFormatOptions } from '../model/transaction';
import { getTransactionStatusLabel } from '../model/transaction-display';
import { getAvailableStatusAction } from '../model/transaction-policy';
import { toTransactionDetailView } from './transaction-detail-presenter';

export interface UseTransactionDetailOptions {
  readonly formatOptions: TransactionFormatOptions;
  readonly knownTransactions: readonly Transaction[] | undefined;
  readonly onEdit: (transaction: Transaction) => void;
}

export function useTransactionDetail({
  formatOptions,
  knownTransactions,
  onEdit,
}: UseTransactionDetailOptions) {
  const { showToast } = useToast();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const deleteMutation = useDeleteTransaction();
  const statusMutation = useUpdateTransactionStatus();

  const detailQuery = useTransactionDetailQuery(
    activeId,
    knownTransactions?.find((tx) => tx.id === activeId),
  );
  const activeTransaction = activeId ? detailQuery.data : undefined;

  const transactionView = useMemo(
    () =>
      activeTransaction ? toTransactionDetailView(activeTransaction, formatOptions) : undefined,
    [activeTransaction, formatOptions],
  );

  const advanceStatus = () => {
    if (!activeTransaction) {
      return;
    }
    const action = getAvailableStatusAction(activeTransaction.status);
    if (!action) {
      return;
    }
    statusMutation.mutate(
      { id: activeTransaction.id, status: action.nextStatus },
      {
        onSuccess: (updated) =>
          showToast({
            title: `Status updated to ${getTransactionStatusLabel(updated.status)}`,
            variant: 'success',
          }),
        onError: (error) =>
          showToast({
            title: 'Failed to update status',
            description: error.message,
            variant: 'danger',
          }),
      },
    );
  };

  const confirmDelete = () => {
    if (!pendingDeleteId) {
      return;
    }
    deleteMutation.mutate(pendingDeleteId, {
      onSuccess: () => {
        setPendingDeleteId(null);
        showToast({ title: 'Transaction deleted', variant: 'info' });
      },
      onError: (error) => {
        setPendingDeleteId(null);
        showToast({
          title: 'Failed to delete transaction',
          description: error instanceof Error ? error.message : undefined,
          variant: 'danger',
        });
      },
    });
  };

  const isStatusPending =
    activeId !== null && statusMutation.isPending && statusMutation.variables.id === activeId;

  return {
    inspect: setActiveId,
    drawer: {
      isOpen: activeTransaction !== undefined,
      transaction: transactionView,
      isStatusPending,
      onClose: () => setActiveId(null),
      onAdvanceStatus: advanceStatus,
      onEdit: () => {
        if (activeTransaction) {
          setActiveId(null);
          onEdit(activeTransaction);
        }
      },
      onDelete: () => {
        setActiveId(null);
        setPendingDeleteId(activeId);
      },
    },
    deleteConfirm: {
      isOpen: pendingDeleteId !== null,
      isPending: deleteMutation.isPending,
      onConfirm: confirmDelete,
      onCancel: () => setPendingDeleteId(null),
    },
  };
}
