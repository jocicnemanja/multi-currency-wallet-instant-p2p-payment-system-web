import '@testing-library/jest-dom/vitest';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, useLocation } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { TRANSACTION_FIXTURES } from '../features/transactions/testing/transaction-fixtures';
import {
  resetTransactionsStore,
  transactionHandlers,
} from '../features/transactions/testing/transaction-handlers';
import { AppProviders } from '../providers/app-providers';
import { Component as TransactionsRoute } from './transactions-route';

const server = setupServer(...transactionHandlers);
const FIRST = TRANSACTION_FIXTURES[0]!;
const ENV = {
  apiBaseUrl: 'http://localhost/api',
  enableMocks: false,
  defaultLocale: 'en-US',
  defaultTimeZone: 'UTC',
};

beforeAll(() => {
  // jsdom does not implement CSS.escape, which react-aria relies on.
  if (typeof globalThis.CSS?.escape !== 'function') {
    Object.defineProperty(globalThis, 'CSS', {
      value: { escape: (value: string) => value.replace(/([^\w-])/g, '\\$1') },
      configurable: true,
    });
  }
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  resetTransactionsStore();
});
afterAll(() => server.close());

function CurrentSearch() {
  return <output data-testid="url">{useLocation().search}</output>;
}

function renderPage(search = '') {
  render(
    <AppProviders env={ENV}>
      <MemoryRouter initialEntries={[`/transactions${search}`]}>
        <TransactionsRoute />
        <CurrentSearch />
      </MemoryRouter>
    </AppProviders>,
  );
  return userEvent.setup({ delay: null });
}

async function openDetails(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: `Inspect ${FIRST.reference_code}` }));
  return screen.findByRole('dialog', { name: 'Transaction details' });
}

describe('transactions route', () => {
  it('hydrates filters from the URL and writes changes back', async () => {
    const user = renderPage('?currency=JPY&size=5');
    expect(await screen.findByText('NTT Communications')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Currency/ })).toHaveTextContent('JPY');
    expect(screen.getByRole('button', { name: /Rows per page/ })).toHaveTextContent('5');

    await user.click(screen.getByRole('button', { name: /Currency/ }));
    await user.click(screen.getByRole('option', { name: 'EUR' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('currency=EUR'));

    await user.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(await screen.findByText(FIRST.counterparty_name!)).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('');
  });

  it('cycles a column through ascending, descending, and unsorted', async () => {
    const user = renderPage();
    const url = screen.getByTestId('url');
    const clickHeader = async () =>
      user.click(await screen.findByRole('columnheader', { name: /Amount/ }));

    await clickHeader();
    await waitFor(() => expect(url).toHaveTextContent('sort=amountMinor%2Casc'));
    await clickHeader();
    await waitFor(() => expect(url).toHaveTextContent('sort=amountMinor%2Cdesc'));
    await clickHeader();
    await waitFor(() => expect(url).not.toHaveTextContent('amountMinor'));
  });

  it('validates and creates a transaction', async () => {
    const user = renderPage();
    await user.click(screen.getByRole('button', { name: 'Add transaction' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add transaction' });

    await user.click(within(dialog).getByRole('button', { name: 'Save transaction' }));
    expect(await within(dialog).findByText('Enter a valid positive amount')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Description'), 'Office chairs');
    await user.type(within(dialog).getByLabelText('Amount'), '249.99');
    await user.click(within(dialog).getByRole('button', { name: /Currency/ }));
    await user.click(screen.getByRole('option', { name: 'GBP' }));
    expect(within(dialog).getByRole('button', { name: /Currency/ })).toHaveTextContent('GBP');
    await user.click(within(dialog).getByRole('button', { name: 'Save transaction' }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(await screen.findByText('Office chairs')).toBeInTheDocument();
  });

  it('shows server errors on the matching field, or on the form when none match', async () => {
    const reject = (fieldErrors: Record<string, string[]>) =>
      server.use(
        http.patch('*/v1/transactions/:id', () =>
          HttpResponse.json(
            { message: 'Request rejected', field_errors: fieldErrors },
            { status: 422 },
          ),
        ),
      );
    const user = renderPage();
    await user.click(within(await openDetails(user)).getByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit transaction' });
    const save = within(dialog).getByRole('button', { name: 'Save transaction' });

    reject({ amount_minor: ['Above the limit'] });
    await user.click(save);
    expect(await within(dialog).findByText('Above the limit')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Amount')).toHaveAttribute('aria-invalid', 'true');

    reject({ something_else: ['Hidden'] });
    await user.click(save);
    expect(await within(dialog).findByText('Request rejected')).toBeInTheDocument();
  });

  it('asks before discarding edits', async () => {
    const user = renderPage();
    await user.click(within(await openDetails(user)).getByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit transaction' });
    await user.type(within(dialog).getByLabelText('Description'), ' v2');

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await user.click(await screen.findByRole('button', { name: 'Keep editing' }));
    expect(within(dialog).getByLabelText('Description')).toHaveValue(`${FIRST.description} v2`);

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await user.click(await screen.findByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it('deletes a transaction after confirmation', async () => {
    const user = renderPage();
    await user.click(within(await openDetails(user)).getByRole('button', { name: 'Delete' }));
    const confirm = await screen.findByRole('dialog', { name: 'Delete transaction?' });
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(screen.queryByText(FIRST.reference_code)).not.toBeInTheDocument());
  });

  it('advances the status from the row and from the drawer', async () => {
    const user = renderPage('?search=Adyen');
    await user.click(await screen.findByRole('button', { name: 'Mark Posted TXN-2026-0003' }));
    expect(
      await screen.findByRole('button', { name: 'Reverse TXN-2026-0003' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Inspect TXN-2026-0003' }));
    const drawer = await screen.findByRole('dialog', { name: 'Transaction details' });
    await user.click(within(drawer).getByRole('button', { name: 'Reverse' }));
    expect(await within(drawer).findByText('Reversed')).toBeInTheDocument();
    expect(within(drawer).queryByRole('button', { name: 'Reverse' })).not.toBeInTheDocument();
  });

  it('offers CSV export for selected rows', async () => {
    const user = renderPage('?currency=JPY');
    await screen.findByText('NTT Communications');
    await user.click(screen.getByLabelText('Select all transactions on this page'));
    expect(screen.getByRole('button', { name: /^Export CSV \(\d+\)$/ })).toBeInTheDocument();
  });
});
