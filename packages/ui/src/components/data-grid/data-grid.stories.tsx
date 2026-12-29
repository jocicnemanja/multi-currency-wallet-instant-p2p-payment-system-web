import type { Meta, StoryObj } from '@storybook/react-vite';
import { useMemo, useState, type ReactElement } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { useTableParams } from '../../hooks/use-table-params';
import type { Tone } from '../../types/primitives';
import { Badge } from '../badge/badge';
import { Button } from '../button/button';
import { FormField } from '../form-field/form-field';
import { SearchInput } from '../search-input/search-input';
import { DataGrid } from './data-grid';
import type { DataGridColumn, DataGridPage, DataGridSort } from './types';

interface LedgerRow {
  readonly id: string;
  readonly reference: string;
  readonly counterparty: string;
  readonly currency: 'USD' | 'EUR' | 'GBP' | 'JPY';
  readonly signedMinor: number;
  readonly formattedAmount: string;
  readonly status: 'POSTED' | 'PENDING' | 'FAILED';
  readonly occurredAt: string;
}

type LedgerSortField = 'reference' | 'counterparty' | 'signedMinor' | 'status' | 'occurredAt';

const LEDGER_ROWS: readonly LedgerRow[] = [
  {
    id: 'tx-1001',
    reference: 'SETTLE-2026-0101',
    counterparty: 'Adyen Clearing BV',
    currency: 'EUR',
    signedMinor: 2450000,
    formattedAmount: '+€24,500.00',
    status: 'POSTED',
    occurredAt: '2026-12-28 14:22 UTC',
  },
  {
    id: 'tx-1002',
    reference: 'SETTLE-2026-0102',
    counterparty: 'Stripe Payments UK',
    currency: 'GBP',
    signedMinor: 1111111,
    formattedAmount: '+£11,111.11',
    status: 'POSTED',
    occurredAt: '2026-12-28 13:05 UTC',
  },
  {
    id: 'tx-1003',
    reference: 'PAYOUT-2026-0103',
    counterparty: 'Cloudflare Infrastructure',
    currency: 'USD',
    signedMinor: -888888,
    formattedAmount: '−$8,888.88',
    status: 'PENDING',
    occurredAt: '2026-12-28 11:40 UTC',
  },
  {
    id: 'tx-1004',
    reference: 'FX-2026-0104',
    counterparty: 'NTT Treasury Tokyo',
    currency: 'JPY',
    signedMinor: -425000,
    formattedAmount: '−¥425,000',
    status: 'FAILED',
    occurredAt: '2026-12-27 22:18 UTC',
  },
  {
    id: 'tx-1005',
    reference: 'SETTLE-2026-0105',
    counterparty: 'Wise Europe SA',
    currency: 'EUR',
    signedMinor: 67540,
    formattedAmount: '+€675.40',
    status: 'POSTED',
    occurredAt: '2026-12-27 18:12 UTC',
  },
  {
    id: 'tx-1006',
    reference: 'PAYOUT-2026-0106',
    counterparty: 'AWS EMEA SARL',
    currency: 'USD',
    signedMinor: -312000,
    formattedAmount: '−$3,120.00',
    status: 'POSTED',
    occurredAt: '2026-12-27 09:30 UTC',
  },
];

const STATUS_TONE: Record<LedgerRow['status'], Tone> = {
  POSTED: 'success',
  PENDING: 'warning',
  FAILED: 'danger',
};

const LEDGER_COLUMNS: readonly DataGridColumn<LedgerRow, LedgerSortField>[] = [
  {
    id: 'reference',
    header: 'Reference',
    isRowHeader: true,
    sortable: true,
    tabularNums: true,
    cell: (row) => <strong>{row.reference}</strong>,
  },
  {
    id: 'counterparty',
    header: 'Counterparty',
    sortable: true,
    cell: (row) => row.counterparty,
  },
  {
    id: 'status',
    header: 'Status',
    sortable: true,
    cell: (row) => <Badge tone={STATUS_TONE[row.status]}>{row.status}</Badge>,
  },
  {
    id: 'signedMinor',
    header: 'Amount',
    sortable: true,
    numeric: true,
    cell: (row) => (
      <span
        style={{
          fontWeight: 600,
          color:
            row.signedMinor >= 0 ? 'var(--color-status-success)' : 'var(--color-status-danger)',
        }}
      >
        {row.formattedAmount}
      </span>
    ),
  },
  {
    id: 'occurredAt',
    header: 'Occurred At',
    sortable: true,
    tabularNums: true,
    cell: (row) => row.occurredAt,
  },
];

function paginateAndSort(
  items: readonly LedgerRow[],
  pageIndex: number,
  pageSize: number,
  sort: DataGridSort<LedgerSortField> | null,
): DataGridPage<LedgerRow> {
  const sorted = [...items];
  if (sort) {
    const dir = sort.direction === 'asc' ? 1 : -1;
    sorted.sort((a, b) => {
      if (sort.field === 'signedMinor') {
        return (a.signedMinor - b.signedMinor) * dir;
      }
      return a[sort.field].localeCompare(b[sort.field]) * dir;
    });
  }
  const totalElements = sorted.length;
  const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / pageSize);
  const start = pageIndex * pageSize;
  return {
    content: sorted.slice(start, start + pageSize),
    number: pageIndex,
    size: pageSize,
    totalElements,
    totalPages,
  };
}

function InteractiveLedgerDemo(): ReactElement {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);
  const [sort, setSort] = useState<DataGridSort<LedgerSortField> | null>({
    field: 'occurredAt',
    direction: 'desc',
  });
  const [lastExport, setLastExport] = useState<string | null>(null);

  const pageData = useMemo(() => paginateAndSort(LEDGER_ROWS, page, size, sort), [page, size, sort]);

  const handleSort = (field: LedgerSortField) => {
    setPage(0);
    setSort((prev) => {
      if (!prev || prev.field !== field) return { field, direction: 'asc' };
      if (prev.direction === 'asc') return { field, direction: 'desc' };
      return null;
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {lastExport ? (
        <output
          style={{
            fontSize: '0.8125rem',
            padding: '0.5rem 0.75rem',
            borderRadius: 'var(--primitive-radius-md)',
            backgroundColor: 'var(--color-bg-subtle)',
          }}
        >
          {lastExport}
        </output>
      ) : null}
      <DataGrid
        aria-label="Settlement ledger"
        data={pageData}
        columns={LEDGER_COLUMNS}
        getRowId={(row) => row.id}
        pagination={{
          onPageChange: setPage,
          pageSizeOptions: [5, 10, 20],
          onPageSizeChange: (nextSize) => {
            setSize(nextSize);
            setPage(0);
          },
        }}
        sorting={{ value: sort, onSort: handleSort }}
        selection={{
          mode: 'multiple',
          selectAllLabel: 'Select all ledger entries on this page',
          getRowLabel: (row) => `Select ${row.reference}`,
          renderBulkActions: ({ selectedIds, selectedCount, clearSelection }) => (
            <Button
              variant="secondary"
              onPress={() => {
                setLastExport(`Exported ${selectedCount} rows: ${selectedIds.join(', ')}`);
                clearSelection();
              }}
            >
              Export CSV ({selectedCount})
            </Button>
          ),
        }}
      />
    </div>
  );
}

type DemoFilters = {
  readonly status: '' | LedgerRow['status'];
  readonly currency: '' | LedgerRow['currency'];
};

function UrlSyncedGridInner(): ReactElement {
  const location = useLocation();
  const table = useTableParams<DemoFilters, LedgerSortField>({
    defaultSize: 5,
    defaultSort: { field: 'occurredAt', direction: 'desc' },
    allowedSortFields: ['reference', 'counterparty', 'signedMinor', 'status', 'occurredAt'],
    defaultFilters: { status: '', currency: '' },
    allowedFilterValues: {
      status: ['POSTED', 'PENDING', 'FAILED'],
      currency: ['USD', 'EUR', 'GBP', 'JPY'],
    },
  });

  const filtered = useMemo(() => {
    const q = table.params.search.trim().toLowerCase();
    return LEDGER_ROWS.filter((row) => {
      if (table.params.filters.status && row.status !== table.params.filters.status) return false;
      if (table.params.filters.currency && row.currency !== table.params.filters.currency) {
        return false;
      }
      if (q && !`${row.reference} ${row.counterparty}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [table.params.filters, table.params.search]);

  const pageData = useMemo(
    () => paginateAndSort(filtered, table.params.page, table.params.size, table.params.sort),
    [filtered, table.params.page, table.params.size, table.params.sort],
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.5rem 0.75rem',
          borderRadius: 'var(--primitive-radius-md)',
          backgroundColor: 'var(--color-bg-subtle)',
          border: '1px solid var(--color-border-default)',
          fontFamily: 'var(--primitive-font-mono)',
          fontSize: '0.8125rem',
        }}
      >
        <span>
          Shareable URL: <strong>/reports/ledger{location.search}</strong>
        </span>
      </div>

      <DataGrid
        aria-label="URL-synced settlement report"
        data={pageData}
        columns={LEDGER_COLUMNS}
        getRowId={(row) => row.id}
        pagination={{
          onPageChange: table.setPage,
          pageSizeOptions: [5, 10, 20],
          onPageSizeChange: table.setSize,
        }}
        sorting={{ value: table.params.sort, onSort: table.toggleSort }}
        toolbar={
          <>
            <div style={{ flex: '1 1 14rem' }}>
              <SearchInput
                value={table.params.search}
                placeholder="Search reference or counterparty..."
                onSearchChange={table.setSearch}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '0.75rem' }}>
              <FormField.Root>
                <FormField.Label htmlFor="story-status-filter">Status</FormField.Label>
                <FormField.Select
                  id="story-status-filter"
                  value={table.params.filters.status}
                  onChange={(val) => table.setFilter('status', val as DemoFilters['status'])}
                  options={[
                    { value: '', label: 'All statuses' },
                    { value: 'POSTED', label: 'Posted' },
                    { value: 'PENDING', label: 'Pending' },
                    { value: 'FAILED', label: 'Failed' },
                  ]}
                />
              </FormField.Root>
              <FormField.Root>
                <FormField.Label htmlFor="story-currency-filter">Currency</FormField.Label>
                <FormField.Select
                  id="story-currency-filter"
                  value={table.params.filters.currency}
                  onChange={(val) => table.setFilter('currency', val as DemoFilters['currency'])}
                  options={[
                    { value: '', label: 'All currencies' },
                    { value: 'EUR', label: 'EUR' },
                    { value: 'USD', label: 'USD' },
                    { value: 'GBP', label: 'GBP' },
                    { value: 'JPY', label: 'JPY' },
                  ]}
                />
              </FormField.Root>
              {table.hasActiveFilters ? (
                <Button variant="ghost" onPress={table.resetAll}>
                  Reset filters
                </Button>
              ) : null}
            </div>
          </>
        }
        emptyState={{
          title: 'No matching ledger entries',
          description: 'Try adjusting or resetting your search and filters.',
          action: table.hasActiveFilters ? (
            <Button variant="secondary" onPress={table.resetAll}>
              Reset filters
            </Button>
          ) : undefined,
        }}
      />
    </div>
  );
}

const SAMPLE_PAGE = paginateAndSort(LEDGER_ROWS, 0, 5, { field: 'occurredAt', direction: 'desc' });

const meta = {
  title: 'Components/DataGrid',
  component: DataGrid<LedgerRow, LedgerSortField>,
  tags: ['autodocs'],
  args: {
    'aria-label': 'Settlement ledger',
    data: SAMPLE_PAGE,
    columns: LEDGER_COLUMNS,
    getRowId: (row: LedgerRow) => row.id,
  },
} satisfies Meta<typeof DataGrid<LedgerRow, LedgerSortField>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FintechLedgerInteractive: Story = {
  render: () => <InteractiveLedgerDemo />,
};

export const ServerSideUrlSync: Story = {
  render: () => (
    <MemoryRouter initialEntries={['/reports/ledger?status=POSTED&sort=signedMinor,desc']}>
      <UrlSyncedGridInner />
    </MemoryRouter>
  ),
};

export const LoadingSkeleton: Story = {
  args: {
    data: undefined,
    isLoading: true,
    loadingState: { rows: 5, label: 'Loading settlement entries…' },
  },
};

export const EmptyFilteredWithReset: Story = {
  args: {
    data: { content: [], number: 0, size: 10, totalElements: 0, totalPages: 0 },
    emptyState: {
      title: 'No matching transactions',
      description: 'No settlements match currency "JPY" and status "POSTED".',
      action: <Button variant="secondary">Reset filters</Button>,
    },
  },
};

export const ErrorWithRetry: Story = {
  args: {
    data: undefined,
    isError: true,
    errorState: {
      title: 'Could not load settlements',
      description: 'Upstream ledger gateway timed out (504).',
      retryLabel: 'Retry request',
      onRetry: () => {},
    },
  },
};

export const BackgroundRefetching: Story = {
  args: {
    data: SAMPLE_PAGE,
    isFetching: true,
  },
};

export const OutOfRangePageRecovery: Story = {
  args: {
    data: { content: [], number: 4, size: 5, totalElements: 6, totalPages: 2 },
    pagination: {
      onPageChange: () => {},
    },
  },
};
