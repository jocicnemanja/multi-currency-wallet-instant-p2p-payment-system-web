import { useMemo, type ReactElement } from 'react';
import { Button, ConfirmDialog, DataGrid, PageHeader } from '@repo/ui';
import { useWalletDetail } from './detail/use-wallet-detail';
import { WalletDetailDrawer } from './detail/wallet-detail-drawer';
import { useWalletEditor } from './editor/use-wallet-editor';
import { WalletEditorModal } from './editor/wallet-editor-modal';
import { useWalletList } from './list/use-wallet-list';
import { WalletFilterBar } from './list/wallet-filter-bar';
import { WalletKpiStrip } from './list/wallet-kpi-strip';
import { createWalletTableColumns } from './list/wallet-table-columns';
import type { WalletFormatOptions } from './model/wallet';
import styles from './wallets-view.module.css';

export function WalletsView(formatOptions: WalletFormatOptions): ReactElement {
  const { wallets, summaries, reportActions, filterBar, grid, freezeConfirm } =
    useWalletList(formatOptions);
  const editor = useWalletEditor();
  const { inspect, drawer, statusConfirm } = useWalletDetail({
    formatOptions,
    knownWallets: wallets,
    onEdit: editor.openEdit,
  });

  const { pendingStatusIds, onToggleStatus } = grid;
  const columns = useMemo(
    () =>
      createWalletTableColumns({
        pendingStatusIds,
        onInspect: inspect,
        onToggleStatus,
      }),
    [pendingStatusIds, inspect, onToggleStatus],
  );

  return (
    <div className={styles.view}>
      <PageHeader
        title="Wallets"
        actions={
          <>
            <Button variant="ghost" onPress={reportActions.onCopyReportLink}>
              Copy report link
            </Button>
            <Button
              variant="secondary"
              isDisabled={!reportActions.canExportFiltered || reportActions.isExporting}
              onPress={reportActions.onExportFiltered}
            >
              {reportActions.isExporting ? 'Exporting…' : 'Export CSV'}
            </Button>
            <Button variant="primary" onPress={editor.openCreate}>
              Create wallet
            </Button>
          </>
        }
      />

      <WalletKpiStrip summaries={summaries} isLoading={grid.isLoading} />
      <WalletFilterBar {...filterBar} />

      <DataGrid
        aria-label="Wallets"
        data={grid.data}
        columns={columns}
        getRowId={(row) => row.id}
        pagination={{ onPageChange: grid.onPageChange, onPageSizeChange: grid.onPageSizeChange }}
        sorting={{ value: grid.sort, onSort: grid.onSort }}
        selection={{
          mode: 'multiple',
          resetKey: grid.selectionResetKey,
          selectAllLabel: 'Select all wallets on this page',
          getRowLabel: (row) => `Select ${row.walletCode}`,
          renderBulkActions: ({ selectedIds, selectedCount, clearSelection }) => (
            <Button
              variant="secondary"
              onPress={() => {
                grid.onExportSelected(selectedIds);
                clearSelection();
              }}
            >
              Export CSV ({selectedCount})
            </Button>
          ),
        }}
        isLoading={grid.isLoading}
        isFetching={grid.isFetching}
        isError={grid.isError}
        errorState={{
          title: 'Could not load wallets',
          description: grid.errorMessage,
          onRetry: grid.onRetry,
        }}
        emptyState={
          filterBar.hasActiveFilters
            ? {
                title: 'No matching wallets',
                description: 'Try adjusting or resetting your search and filters.',
                action: (
                  <Button variant="secondary" onPress={filterBar.onReset}>
                    Reset filters
                  </Button>
                ),
              }
            : {
                title: 'No wallets yet',
                description: 'Create your first wallet to get started.',
                action: (
                  <Button variant="primary" onPress={editor.openCreate}>
                    Create wallet
                  </Button>
                ),
              }
        }
      />

      <WalletDetailDrawer {...drawer} />

      <WalletEditorModal
        isOpen={editor.isOpen}
        title={editor.title}
        isEditMode={editor.isEditMode}
        submitLabel={editor.submitLabel}
        options={editor.options}
        control={editor.control}
        register={editor.register}
        errors={editor.errors}
        isSubmitting={editor.isSubmitting}
        onSubmit={editor.submit}
        onClose={editor.requestClose}
      />

      <ConfirmDialog
        {...editor.discardConfirm}
        title="Discard changes?"
        description="Your unsaved changes will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={freezeConfirm.isOpen}
        title="Freeze wallet?"
        description={`Freezing ${freezeConfirm.walletCode} immediately halts outbound transfers until unfrozen.`}
        confirmLabel="Freeze wallet"
        variant="danger"
        isPending={freezeConfirm.isPending}
        onConfirm={freezeConfirm.onConfirm}
        onCancel={freezeConfirm.onCancel}
      />

      <ConfirmDialog
        isOpen={statusConfirm.isOpen}
        title={statusConfirm.title}
        description={statusConfirm.description}
        confirmLabel={statusConfirm.confirmLabel}
        variant="danger"
        isPending={statusConfirm.isPending}
        onConfirm={statusConfirm.onConfirm}
        onCancel={statusConfirm.onCancel}
      />
    </div>
  );
}
