import { useCallback, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { copyTextToClipboard, downloadCsvFile } from '@repo/platform';
import { isApiError, mapPageResponse } from '@repo/sdk';
import { useTableParams, useToast } from '@repo/ui';
import { toWalletExportQuery, toWalletListQuery } from '../api/wallet-adapter';
import { useExportWallets, useUpdateWalletStatus } from '../api/wallet-mutations';
import { useWalletList as useWalletListQuery } from '../api/wallet-queries';
import {
  WALLET_SORT_FIELDS,
  type Wallet,
  type WalletFilterCriteria,
  type WalletFormatOptions,
  type WalletSortField,
} from '../model/wallet';
import { getWalletStatusLabel } from '../model/wallet-display';
import {
  getAvailableWalletStatusAction,
  summarizeWalletsByCurrency,
} from '../model/wallet-policy';
import { buildWalletsCsvFilename, formatWalletsCsv } from './wallet-csv';
import {
  ALLOWED_WALLET_FILTER_VALUES,
  DEFAULT_WALLET_FILTERS,
  DEFAULT_WALLET_PAGE_SIZE,
  DEFAULT_WALLET_SORT,
  WALLET_FILTER_OPTIONS,
  toWalletRowView,
  toWalletSummaryView,
} from './wallet-list-presenter';

interface FreezeConfirmState {
  readonly wallet: Wallet;
  readonly idempotencyKey: string;
}

export function useWalletList({ locale, timeZone }: WalletFormatOptions) {
  const { showToast } = useToast();
  const location = useLocation();
  const table = useTableParams<WalletFilterCriteria, WalletSortField>({
    defaultSize: DEFAULT_WALLET_PAGE_SIZE,
    defaultSort: DEFAULT_WALLET_SORT,
    allowedSortFields: WALLET_SORT_FIELDS,
    defaultFilters: DEFAULT_WALLET_FILTERS,
    allowedFilterValues: ALLOWED_WALLET_FILTER_VALUES,
  });
  const listQuery = useWalletListQuery(toWalletListQuery(table.params));
  const { mutateAsync: updateStatusAsync } = useUpdateWalletStatus();
  const { mutate: runExport, isPending: isExporting } = useExportWallets();

  const inFlightStatusIdsRef = useRef<Set<string>>(new Set());
  const inFlightFreezeRef = useRef(false);
  const unfreezeKeysRef = useRef<Map<string, string>>(new Map());

  const [pendingStatusIds, setPendingStatusIds] = useState<ReadonlySet<string>>(() => new Set());
  const [freezeConfirm, setFreezeConfirm] = useState<FreezeConfirmState | null>(null);
  const [isFreezePending, setFreezePending] = useState(false);

  const wallets = listQuery.data?.content;
  const totalElements = listQuery.data?.totalElements ?? 0;
  const formatOptions = useMemo(() => ({ locale, timeZone }), [locale, timeZone]);

  const rows = useMemo(
    () =>
      listQuery.data
        ? mapPageResponse(listQuery.data, (wallet) => toWalletRowView(wallet, formatOptions))
        : undefined,
    [listQuery.data, formatOptions],
  );

  const summaries = useMemo(
    () =>
      summarizeWalletsByCurrency(wallets ?? []).map((summary) =>
        toWalletSummaryView(summary, locale),
      ),
    [wallets, locale],
  );

  const exportSelected = (selectedIds: readonly string[]) => {
    const selected = new Set(selectedIds);
    const rowsToExport = (wallets ?? []).filter((wallet) => selected.has(wallet.id));
    if (rowsToExport.length === 0) {
      return;
    }
    downloadCsvFile(buildWalletsCsvFilename(), formatWalletsCsv(rowsToExport));
    showToast({
      title: `Exported ${rowsToExport.length} wallet${rowsToExport.length === 1 ? '' : 's'}`,
      variant: 'success',
    });
  };

  const exportFiltered = useCallback(() => {
    const exportQuery = toWalletExportQuery(table.params);
    runExport(exportQuery, {
      onSuccess: (exportedRows) => {
        if (exportedRows.length === 0) {
          showToast({
            title: 'No matching wallets to export',
            variant: 'info',
          });
          return;
        }
        downloadCsvFile(
          buildWalletsCsvFilename({ filtered: table.hasActiveFilters }),
          formatWalletsCsv(exportedRows),
        );
        showToast({
          title: `Exported ${exportedRows.length} wallet${exportedRows.length === 1 ? '' : 's'}`,
          variant: 'success',
        });
      },
      onError: (error) =>
        showToast({
          title: 'Failed to export wallets',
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

  const setRowPending = useCallback((id: string, pending: boolean) => {
    if (pending) {
      inFlightStatusIdsRef.current.add(id);
    } else {
      inFlightStatusIdsRef.current.delete(id);
    }
    setPendingStatusIds(new Set(inFlightStatusIdsRef.current));
  }, []);

  const toggleStatus = useCallback(
    (id: string) => {
      const current = wallets?.find((wallet) => wallet.id === id);
      if (!current) {
        return;
      }
      const action = getAvailableWalletStatusAction(current.status);
      if (!action) {
        return;
      }
      if (action.requiresConfirmation) {
        setFreezeConfirm({ wallet: current, idempotencyKey: crypto.randomUUID() });
        return;
      }
      if (inFlightStatusIdsRef.current.has(id)) {
        return;
      }
      const existingKey = unfreezeKeysRef.current.get(id);
      const idempotencyKey = existingKey ?? crypto.randomUUID();
      if (!existingKey) {
        unfreezeKeysRef.current.set(id, idempotencyKey);
      }

      setRowPending(id, true);
      void updateStatusAsync({ id, status: action.nextStatus, idempotencyKey })
        .then((updated) => {
          unfreezeKeysRef.current.delete(id);
          showToast({
            title: `Wallet status updated to ${getWalletStatusLabel(updated.status)}`,
            variant: 'success',
          });
        })
        .catch((error: unknown) => {
          if (isApiError(error) && !error.isRetryable) {
            unfreezeKeysRef.current.delete(id);
          }
          showToast({
            title: 'Failed to update wallet status',
            description: error instanceof Error ? error.message : undefined,
            variant: 'danger',
          });
        })
        .finally(() => {
          setRowPending(id, false);
        });
    },
    [setRowPending, showToast, updateStatusAsync, wallets],
  );

  const confirmFreeze = useCallback(() => {
    if (!freezeConfirm || inFlightFreezeRef.current) {
      return;
    }
    const { wallet, idempotencyKey } = freezeConfirm;
    inFlightFreezeRef.current = true;
    setFreezePending(true);
    setRowPending(wallet.id, true);

    void updateStatusAsync({ id: wallet.id, status: 'FROZEN', idempotencyKey })
      .then((updated) => {
        setFreezeConfirm(null);
        showToast({
          title: `Wallet status updated to ${getWalletStatusLabel(updated.status)}`,
          variant: 'success',
        });
      })
      .catch((error: unknown) => {
        if (isApiError(error) && !error.isRetryable) {
          setFreezeConfirm(null);
        }
        showToast({
          title: 'Failed to freeze wallet',
          description: error instanceof Error ? error.message : undefined,
          variant: 'danger',
        });
      })
      .finally(() => {
        inFlightFreezeRef.current = false;
        setFreezePending(false);
        setRowPending(wallet.id, false);
      });
  }, [freezeConfirm, setRowPending, showToast, updateStatusAsync]);

  const cancelFreeze = useCallback(() => {
    if (inFlightFreezeRef.current) {
      return;
    }
    setFreezeConfirm(null);
  }, []);

  const { params } = table;

  return {
    wallets,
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
      options: WALLET_FILTER_OPTIONS,
      hasActiveFilters: table.hasActiveFilters,
      onSearchChange: table.setSearch,
      onFilterChange: (key: keyof WalletFilterCriteria, value: string) =>
        table.setFilter(key, value as WalletFilterCriteria[typeof key]),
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
      pendingStatusIds,
      onToggleStatus: toggleStatus,
      onExportSelected: exportSelected,
    },
    freezeConfirm: {
      isOpen: freezeConfirm !== null,
      walletCode: freezeConfirm?.wallet.walletCode ?? '',
      isPending: isFreezePending,
      onConfirm: confirmFreeze,
      onCancel: cancelFreeze,
    },
  };
}
