import { useCallback, useMemo, useState } from 'react';
import { useTableParams, useToast } from '@repo/ui';
import { downloadCsvFile, mapPageResponse } from '@repo/utils';
import {
  DEFAULT_TRANSACTION_FILTERS,
  DEFAULT_TRANSACTION_PAGE_SIZE,
  DEFAULT_TRANSACTION_SORT,
  formatTransactionsCsv,
  getAvailableStatusAction,
  getTransactionStatusLabel,
  summarizeTransactionsByCurrency,
} from '../domain/transaction.rules';
import { toTransactionListQuery } from '../mappers/transaction.mapper';
import {
  TRANSACTION_FILTER_OPTIONS,
  toTransactionRowView,
  toTransactionSummaryView,
} from '../mappers/transaction-view.mapper';
import type {
  TransactionFilters,
  TransactionFormatOptions,
  TransactionSortField,
} from '../types/transaction.types';
import { useTransactionEditor } from './use-transaction-editor';
import { useDeleteTransaction, useUpdateTransactionStatus } from './use-transaction-mutations';
import { useTransactionDetail, useTransactionList } from './use-transaction-queries';

export function useTransactionsPage({ locale, timeZone }: TransactionFormatOptions) {
  const { showToast } = useToast();
  const table = useTableParams<TransactionFilters, TransactionSortField>({
    defaultSize: DEFAULT_TRANSACTION_PAGE_SIZE,
    defaultSort: DEFAULT_TRANSACTION_SORT,
    defaultFilters: DEFAULT_TRANSACTION_FILTERS,
  });
  const listQuery = useTransactionList(toTransactionListQuery(table.params));
  const deleteMutation = useDeleteTransaction();
  const { mutate: updateStatus, ...statusMutation } = useUpdateTransactionStatus();
  const editor = useTransactionEditor();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const transactions = listQuery.data?.content;
  const formatOptions = useMemo(() => ({ locale, timeZone }), [locale, timeZone]);

  const rows = useMemo(
    () =>
      listQuery.data
        ? mapPageResponse(listQuery.data, (tx) => toTransactionRowView(tx, formatOptions))
        : undefined,
    [listQuery.data, formatOptions],
  );

  const summaries = useMemo(
    () =>
      summarizeTransactionsByCurrency(transactions ?? []).map((totals) =>
        toTransactionSummaryView(totals, locale),
      ),
    [transactions, locale],
  );

  const detailQuery = useTransactionDetail(
    activeId,
    transactions?.find((tx) => tx.id === activeId),
  );
  const activeTransaction = activeId ? detailQuery.data : undefined;

  const exportSelected = (selectedIds: readonly string[]) => {
    const selected = new Set(selectedIds);
    const rowsToExport = (transactions ?? []).filter((tx) => selected.has(tx.id));
    if (rowsToExport.length === 0) {
      return;
    }
    downloadCsvFile(
      `transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      formatTransactionsCsv(rowsToExport),
    );
    showToast({
      title: `Exported ${rowsToExport.length} transaction${rowsToExport.length === 1 ? '' : 's'}`,
      variant: 'success',
    });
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

  const advanceStatus = useCallback(
    (id: string) => {
      const current =
        activeTransaction?.id === id ? activeTransaction : transactions?.find((tx) => tx.id === id);
      const action = current ? getAvailableStatusAction(current.status) : null;
      if (!action) {
        return;
      }
      updateStatus(
        { id, status: action.nextStatus },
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
    },
    [activeTransaction, showToast, transactions, updateStatus],
  );
  const pendingStatusId = statusMutation.isPending ? statusMutation.variables.id : null;

  const { params } = table;

  return {
    summaries,
    filters: {
      search: params.search,
      values: params.filters,
      options: TRANSACTION_FILTER_OPTIONS,
      hasActiveFilters: table.hasActiveFilters,
      onSearchChange: table.setSearch,
      onFilterChange: (key: keyof TransactionFilters, value: string) =>
        table.setFilter(key, value as TransactionFilters[typeof key]),
      onReset: table.resetAll,
    },
    grid: {
      data: rows,
      sort: params.sort,
      selectionResetKey: JSON.stringify([params.search, params.filters]),
      isLoading: listQuery.isLoading,
      isFetching: listQuery.isFetching,
      isError: listQuery.isError,
      errorMessage: listQuery.error?.message,
      onPageChange: table.setPage,
      onPageSizeChange: table.setSize,
      onSort: table.toggleSort,
      onRetry: () => void listQuery.refetch(),
      pendingStatusId,
      onInspect: setActiveId,
      onAdvanceStatus: advanceStatus,
      onExportSelected: exportSelected,
    },
    details: {
      isOpen: activeTransaction !== undefined,
      transaction: activeTransaction
        ? toTransactionRowView(activeTransaction, formatOptions)
        : undefined,
      isStatusPending: activeId !== null && pendingStatusId === activeId,
      onClose: () => setActiveId(null),
      onAdvanceStatus: () => {
        if (activeId) {
          advanceStatus(activeId);
        }
      },
      onEdit: () => {
        if (activeTransaction) {
          setActiveId(null);
          editor.openEdit(activeTransaction);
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
    editor,
  };
}
