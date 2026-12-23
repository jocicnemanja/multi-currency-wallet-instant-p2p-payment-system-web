import '@testing-library/jest-dom/vitest';

import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { createQueryClient } from '../../../api/query-client';
import { setTransactionApiLatency } from '../api/transaction-api';
import { resetMockTransactions } from '../api/transaction-mock-db';
import { TransactionsPage } from './transactions-page';

beforeAll(() => {
  if (typeof globalThis.CSS === 'undefined' || typeof globalThis.CSS.escape !== 'function') {
    Object.defineProperty(globalThis, 'CSS', {
      value: { escape: (value: string) => value.replace(/([^\w-])/g, '\\$1') },
      writable: true,
    });
  }
});

function renderTransactionsPage(initialEntry = '/transactions') {
  const queryClient = createQueryClient();

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/transactions" element={<TransactionsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('TransactionsPage', () => {
  beforeEach(() => {
    setTransactionApiLatency(0);
    resetMockTransactions();
  });

  it('hydrates filters, currency, page size, and sort from a bookmarked URL', async () => {
    renderTransactionsPage('/transactions?currency=EUR&status=POSTED&size=5&sort=amountMinor,desc');

    expect(await screen.findByText('Stripe Payments Europe')).toBeInTheDocument();
    expect(screen.getByLabelText('Currency')).toHaveValue('EUR');
    expect(screen.getByLabelText('Status')).toHaveValue('POSTED');
    expect(screen.getByLabelText('Rows per page')).toHaveValue('5');
    expect(
      screen.getByText('?currency=EUR&status=POSTED&size=5&sort=amountMinor%2Cdesc'),
    ).toBeInTheDocument();
  });

  it('syncs filter selections into URL search params and updates the Spring Page table', async () => {
    const user = userEvent.setup();
    renderTransactionsPage('/transactions');

    expect(await screen.findByText('Nordic Cloud AB')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Currency'), 'JPY');

    await waitFor(() => {
      expect(screen.getByText('NTT Communications')).toBeInTheDocument();
    });
    expect(screen.getByText('?currency=JPY')).toBeInTheDocument();
  });

  it('advances a PENDING transaction to POSTED via TanStack Query mutation', async () => {
    const user = userEvent.setup();
    renderTransactionsPage('/transactions?search=Adyen');

    expect(await screen.findByText('Adyen NV')).toBeInTheDocument();
    const markPostedButton = screen.getByRole('button', { name: 'Mark Posted' });

    await user.click(markPostedButton);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Reverse' })).toBeInTheDocument();
    });
  });
});
