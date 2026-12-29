import { useMemo, type ReactElement } from 'react';
import { Button, ConfirmDialog, DataGrid, PageHeader } from '@repo/ui';
import { TransactionDetailDrawer } from './detail/transaction-detail-drawer';
import { useTransactionDetail } from './detail/use-transaction-detail';
import { TransactionEditorModal } from './editor/transaction-editor-modal';
import { useTransactionEditor } from './editor/use-transaction-editor';
import { TransactionFilterBar } from './list/transaction-filter-bar';
import { TransactionKpiStrip } from './list/transaction-kpi-strip';
import { createTransactionTableColumns } from './list/transaction-table-columns';
import { useTransactionList } from './list/use-transaction-list';
import type { TransactionFormatOptions } from './model/transaction';
import styles from './transactions-view.module.css';

export function TransactionsView(formatOptions: TransactionFormatOptions): ReactElement {
  const { transactions, summaries, reportActions, filterBar, grid } =
    useTransactionList(formatOptions);
  const editor = useTransactionEditor();
  const { inspect, drawer, deleteConfirm } = useTransactionDetail({
    formatOptions,
    knownTransactions: transactions,
    onEdit: editor.openEdit,
  });

  const { pendingStatusId, onAdvanceStatus } = grid;
  const columns = useMemo(
    () =>
      createTransactionTableColumns({
        pendingStatusId,
        onInspect: inspect,
        onAdvanceStatus,
      }),
    [pendingStatusId, inspect, onAdvanceStatus],
  );

  return (
    <div className={styles.view}>
      <PageHeader
        title="Transactions"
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
              Add transaction
            </Button>
          </>
        }
      />

      <TransactionKpiStrip summaries={summaries} isLoading={grid.isLoading} />
      <TransactionFilterBar {...filterBar} />

      <DataGrid
        aria-label="Transactions"
        data={grid.data}
        columns={columns}
        getRowId={(row) => row.id}
        pagination={{ onPageChange: grid.onPageChange, onPageSizeChange: grid.onPageSizeChange }}
        sorting={{ value: grid.sort, onSort: grid.onSort }}
        selection={{
          mode: 'multiple',
          resetKey: grid.selectionResetKey,
          selectAllLabel: 'Select all transactions on this page',
          getRowLabel: (row) => `Select ${row.referenceCode}`,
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
          title: 'Could not load transactions',
          description: grid.errorMessage,
          onRetry: grid.onRetry,
        }}
        emptyState={
          filterBar.hasActiveFilters
            ? {
                title: 'No matching transactions',
                description: 'Try adjusting or resetting your search and filters.',
                action: (
                  <Button variant="secondary" onPress={filterBar.onReset}>
                    Reset filters
                  </Button>
                ),
              }
            : {
                title: 'No transactions yet',
                description: 'Add your first transaction to get started.',
              }
        }
      />

      <TransactionDetailDrawer {...drawer} />

      <TransactionEditorModal
        isOpen={editor.isOpen}
        title={editor.title}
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
        {...deleteConfirm}
        title="Delete transaction?"
        description="This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
}
