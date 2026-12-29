import { useCallback, useMemo } from 'react';
import { useLocation } from 'react-router';
import { copyTextToClipboard, downloadCsvFile } from '@repo/platform';
import { mapPageResponse } from '@repo/sdk';
import { useTableParams, useToast } from '@repo/ui';
import { toTransactionExportQuery, toTransactionListQuery } from '../api/transaction-adapter';
import { useExportTransactions, useUpdateTransactionStatus } from '../api/transaction-mutations';
import { useTransactionList as useTransactionListQuery } from '../api/transaction-queries';
import {
  TRANSACTION_SORT_FIELDS,
  type TransactionFilterCriteria,
  type TransactionFormatOptions,
  type TransactionSortField,
} from '../model/transaction';
import { getTransactionStatusLabel } from '../model/transaction-display';
import {
  getAvailableStatusAction,
  summarizeTransactionsByCurrency,
} from '../model/transaction-policy';
import { buildTransactionsCsvFilename, formatTransactionsCsv } from './transaction-csv';
import {
  ALLOWED_TRANSACTION_FILTER_VALUES,
  DEFAULT_TRANSACTION_FILTERS,
  DEFAULT_TRANSACTION_PAGE_SIZE,
  DEFAULT_TRANSACTION_SORT,
  TRANSACTION_FILTER_OPTIONS,
  toTransactionRowView,
  toTransactionSummaryView,
} from './transaction-list-presenter';

export function useTransactionList({ locale, timeZone }: TransactionFormatOptions) {
  const { showToast } = useToast();
  const location = useLocation();
  const table = useTableParams<TransactionFilterCriteria, TransactionSortField>({
    defaultSize: DEFAULT_TRANSACTION_PAGE_SIZE,
    defaultSort: DEFAULT_TRANSACTION_SORT,
    allowedSortFields: TRANSACTION_SORT_FIELDS,
    defaultFilters: DEFAULT_TRANSACTION_FILTERS,
    allowedFilterValues: ALLOWED_TRANSACTION_FILTER_VALUES,
  });
  const listQuery = useTransactionListQuery(toTransactionListQuery(table.params));
  const { mutate: updateStatus, ...statusMutation } = useUpdateTransactionStatus();
  const { mutate: runExport, isPending: isExporting } = useExportTransactions();

  const transactions = listQuery.data?.content;
  const totalElements = listQuery.data?.totalElements ?? 0;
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

  const exportSelected = (selectedIds: readonly string[]) => {
    const selected = new Set(selectedIds);
    const rowsToExport = (transactions ?? []).filter((tx) => selected.has(tx.id));
    if (rowsToExport.length === 0) {
      return;
    }
    downloadCsvFile(buildTransactionsCsvFilename(), formatTransactionsCsv(rowsToExport));
    showToast({
      title: `Exported ${rowsToExport.length} transaction${rowsToExport.length === 1 ? '' : 's'}`,
      variant: 'success',
    });
  };

  const exportFiltered = useCallback(() => {
    const exportQuery = toTransactionExportQuery(table.params);
    runExport(exportQuery, {
      onSuccess: (exportedRows) => {
        if (exportedRows.length === 0) {
          showToast({
            title: 'No matching transactions to export',
            variant: 'info',
          });
          return;
        }
        downloadCsvFile(
          buildTransactionsCsvFilename({ filtered: table.hasActiveFilters }),
          formatTransactionsCsv(exportedRows),
        );
        showToast({
          title: `Exported ${exportedRows.length} transaction${exportedRows.length === 1 ? '' : 's'}`,
          variant: 'success',
        });
      },
      onError: (error) =>
        showToast({
          title: 'Failed to export transactions',
          description: error.message,
          variant: 'danger',
        }),
    });
  }, [runExport, showToast, table.hasActiveFilters, table.params]);

  const copyReportLink = useCallback(async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${origin}${location.pathname}${location.search}`;
    const copied = await copyTextToClipboard(shareUrl);
    if (copied) {
      showToast({
        title: 'Report link copied to clipboard',
        variant: 'success',
      });
    } else {
      showToast({
        title: 'Could not copy report link',
        variant: 'danger',
      });
    }
  }, [location.pathname, location.search, showToast]);

  const advanceStatus = useCallback(
    (id: string) => {
      const current = transactions?.find((tx) => tx.id === id);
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
    [showToast, transactions, updateStatus],
  );

  const pendingStatusId = statusMutation.isPending ? statusMutation.variables.id : null;
  const { params } = table;

  return {
    transactions,
    summaries,
    reportActions: {
      isExporting,
      canExportFiltered: !listQuery.isLoading && totalElements > 0,
      onExportFiltered: exportFiltered,
      onCopyReportLink: () => void copyReportLink(),
    },
    filterBar: {
      search: params.search,
      values: params.filters,
      options: TRANSACTION_FILTER_OPTIONS,
      hasActiveFilters: table.hasActiveFilters,
      onSearchChange: table.setSearch,
      onFilterChange: (key: keyof TransactionFilterCriteria, value: string) =>
        table.setFilter(key, value as TransactionFilterCriteria[typeof key]),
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
      onAdvanceStatus: advanceStatus,
      onExportSelected: exportSelected,
    },
  };
}
