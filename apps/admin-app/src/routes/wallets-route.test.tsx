import '@testing-library/jest-dom/vitest';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, useLocation } from 'react-router';
import { axe } from 'vitest-axe';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ToastRegion } from '@repo/ui';
import { WALLET_FIXTURES } from '../features/wallets/testing/wallet-fixtures';
import { resetWalletsStore, walletHandlers } from '../features/wallets/testing/wallet-handlers';
import { AppProviders } from '../providers/app-providers';
import { Component as WalletsRoute } from './wallets-route';

const server = setupServer(...walletHandlers);
const ACTIVE_NON_ZERO = WALLET_FIXTURES.find((w) => w.id === 'wlt-1001')!;
const ACTIVE_ZERO = WALLET_FIXTURES.find((w) => w.id === 'wlt-1004')!;
const ENV = {
  apiBaseUrl: 'http://localhost/api',
  enableMocks: false,
  defaultLocale: 'en-US',
  defaultTimeZone: 'UTC',
};

beforeAll(() => {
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
  resetWalletsStore();
});
afterAll(() => server.close());

function CurrentSearch() {
  return <output data-testid="url">{useLocation().search}</output>;
}

function renderPage(search = '') {
  const result = render(
    <AppProviders env={ENV}>
      <MemoryRouter initialEntries={[`/wallets${search}`]}>
        <main>
          <WalletsRoute />
        </main>
        <ToastRegion />
        <CurrentSearch />
      </MemoryRouter>
    </AppProviders>,
  );
  return { user: userEvent.setup({ delay: null }), ...result };
}

async function openDetails(user: ReturnType<typeof userEvent.setup>, walletCode: string) {
  await user.click(await screen.findByRole('button', { name: `Inspect ${walletCode}` }));
  return screen.findByRole('dialog', { name: 'Wallet details' });
}

describe('wallets route', () => {
  it('hydrates filters from the URL, updates filters, and resets back to all wallets', async () => {
    const { user } = renderPage('?currency=JPY&size=5');
    expect(await screen.findByText('Kanto Telecom KK')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Currency/ })).toHaveTextContent('JPY');
    expect(screen.getByRole('button', { name: /Rows per page/ })).toHaveTextContent('5');

    await user.click(screen.getByRole('button', { name: /Currency/ }));
    await user.click(screen.getByRole('option', { name: 'EUR' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('currency=EUR'));

    await user.click(screen.getByRole('button', { name: /Account type/ }));
    await user.click(screen.getByRole('option', { name: 'Merchant' }));
    await waitFor(() =>
      expect(screen.getByTestId('url')).toHaveTextContent('accountType=MERCHANT'),
    );

    await user.click(screen.getByRole('button', { name: /Status/ }));
    await user.click(screen.getByRole('option', { name: 'Active' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('status=ACTIVE'));

    await user.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(await screen.findByText(ACTIVE_NON_ZERO.owner_name)).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('');
  });

  it('cycles the Available column through ascending, descending, and unsorted', async () => {
    const { user } = renderPage();
    const url = screen.getByTestId('url');
    const clickHeader = async () =>
      user.click(await screen.findByRole('columnheader', { name: /Available/ }));

    await clickHeader();
    await waitFor(() => expect(url).toHaveTextContent('sort=availableBalanceMinor%2Casc'));
    await clickHeader();
    await waitFor(() => expect(url).toHaveTextContent('sort=availableBalanceMinor%2Cdesc'));
    await clickHeader();
    await waitFor(() => expect(url).not.toHaveTextContent('availableBalanceMinor'));
  });

  it('validates and creates a new wallet with zero initial balances', async () => {
    const { user } = renderPage();
    await user.click(screen.getByRole('button', { name: 'Create wallet' }));
    const dialog = await screen.findByRole('dialog', { name: 'Create wallet' });

    await user.click(within(dialog).getByRole('button', { name: 'Create wallet' }));
    expect(
      await within(dialog).findByText('Label must be at least 2 characters'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Enter a valid positive daily limit'),
    ).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Label'), 'APAC Clearing Pool');
    await user.type(within(dialog).getByLabelText('Owner ID'), 'org-apac-77');
    await user.type(within(dialog).getByLabelText('Owner name'), 'APAC Settlement Pte');
    await user.click(within(dialog).getByRole('button', { name: /Account type/ }));
    await user.click(screen.getByRole('option', { name: 'Treasury' }));
    await user.click(within(dialog).getByRole('button', { name: /Currency/ }));
    await user.click(screen.getByRole('option', { name: 'GBP' }));
    await user.type(within(dialog).getByLabelText('Daily transfer limit'), '50000.00');
    await user.click(within(dialog).getByRole('button', { name: 'Create wallet' }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(await screen.findByText('APAC Clearing Pool')).toBeInTheDocument();
    const row = screen.getByText('APAC Clearing Pool').closest('tr')!;
    expect(within(row).getAllByText('£0.00')).toHaveLength(2);
  });

  it('locks immutable fields on edit, maps server errors, and guards dirty discard', async () => {
    const reject = (fieldErrors: Record<string, string[]>) =>
      server.use(
        http.patch('*/v1/wallets/:id', () =>
          HttpResponse.json(
            { message: 'Wallet update rejected', field_errors: fieldErrors },
            { status: 422 },
          ),
        ),
      );

    const { user } = renderPage();
    const drawer = await openDetails(user, ACTIVE_NON_ZERO.wallet_code);
    await user.click(within(drawer).getByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit wallet' });

    expect(within(dialog).getByLabelText('Owner ID')).toHaveAttribute('readonly');
    expect(within(dialog).getByRole('button', { name: /Currency/ })).toBeDisabled();

    const save = within(dialog).getByRole('button', { name: 'Save wallet' });
    reject({ daily_limit_minor: ['Exceeds risk policy'] });
    await user.click(save);
    expect(await within(dialog).findByText('Exceeds risk policy')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Daily transfer limit')).toHaveAttribute(
      'aria-invalid',
      'true',
    );

    reject({ unrecognized: ['Hidden'] });
    await user.click(save);
    expect(await within(dialog).findByText('Wallet update rejected')).toBeInTheDocument();

    // Dirty discard confirmation
    const labelInput = within(dialog).getByLabelText('Label');
    await user.type(labelInput, ' v2');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await user.click(await screen.findByRole('button', { name: 'Keep editing' }));
    expect(labelInput).toHaveValue(`${ACTIVE_NON_ZERO.label} v2`);

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await user.click(await screen.findByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());

    // Successful update
    server.resetHandlers();
    const drawerAgain = await openDetails(user, ACTIVE_NON_ZERO.wallet_code);
    await user.click(within(drawerAgain).getByRole('button', { name: 'Edit' }));
    const editDialog = await screen.findByRole('dialog', { name: 'Edit wallet' });
    const editLabel = within(editDialog).getByLabelText('Label');
    await user.clear(editLabel);
    await user.type(editLabel, 'Primary Operating Updated');
    await user.click(within(editDialog).getByRole('button', { name: 'Save wallet' }));
    await waitFor(() => expect(editDialog).not.toBeInTheDocument());
    expect(await screen.findByText('Primary Operating Updated')).toBeInTheDocument();
  });

  it('runs the full Freeze, Unfreeze, non-zero close blocker, and permanent Close lifecycle', async () => {
    const { user } = renderPage(`?search=${ACTIVE_NON_ZERO.wallet_code}`);
    await user.click(
      await screen.findByRole('button', { name: `Freeze ${ACTIVE_NON_ZERO.wallet_code}` }),
    );
    const freezeConfirm = await screen.findByRole('dialog', { name: 'Freeze wallet?' });
    await user.click(within(freezeConfirm).getByRole('button', { name: 'Freeze wallet' }));
    expect(
      await screen.findByRole('button', { name: `Unfreeze ${ACTIVE_NON_ZERO.wallet_code}` }),
    ).toBeInTheDocument();

    // Unfreeze directly
    await user.click(
      screen.getByRole('button', { name: `Unfreeze ${ACTIVE_NON_ZERO.wallet_code}` }),
    );
    expect(
      await screen.findByRole('button', { name: `Freeze ${ACTIVE_NON_ZERO.wallet_code}` }),
    ).toBeInTheDocument();

    // Non-zero wallet cannot be closed from drawer
    const nonZeroDrawer = await openDetails(user, ACTIVE_NON_ZERO.wallet_code);
    const blockedCloseBtn = within(nonZeroDrawer).getByRole('button', { name: 'Close wallet' });
    expect(blockedCloseBtn).toBeDisabled();
    expect(
      within(nonZeroDrawer).getByText(
        'Available and reserved balances must be zero before closing.',
      ),
    ).toBeInTheDocument();
    await user.click(within(nonZeroDrawer).getByRole('button', { name: 'Close' }));

    // Switch search to zero-balance active wallet and close permanently
    const searchInput = screen.getByRole('searchbox');
    await user.clear(searchInput);
    await user.type(searchInput, ACTIVE_ZERO.wallet_code);
    const zeroDrawer = await openDetails(user, ACTIVE_ZERO.wallet_code);
    const closeWalletBtn = within(zeroDrawer).getByRole('button', { name: 'Close wallet' });
    expect(closeWalletBtn).toBeEnabled();
    await user.click(closeWalletBtn);

    const closeConfirm = await screen.findByRole('dialog', { name: 'Close wallet permanently?' });
    // Drawer stays open underneath ConfirmDialog
    expect(zeroDrawer).toBeInTheDocument();
    await user.click(within(closeConfirm).getByRole('button', { name: 'Close wallet' }));

    await waitFor(() => expect(closeConfirm).not.toBeInTheDocument());
    expect(await within(zeroDrawer).findByText('Closed')).toBeInTheDocument();
    expect(within(zeroDrawer).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(
      within(zeroDrawer).queryByRole('button', { name: 'Close wallet' }),
    ).not.toBeInTheDocument();
  });

  it('recovers from list fetch failure via Retry', async () => {
    server.use(
      http.get('*/v1/wallets', () =>
        HttpResponse.json(
          { message: 'Temporary database error' },
          { status: 500, headers: { 'Retry-After': '0' } },
        ),
      ),
    );

    const { user } = renderPage();
    const alert = await screen.findByRole('alert', undefined, { timeout: 5000 });
    expect(alert).toHaveTextContent('Could not load wallets');

    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(ACTIVE_NON_ZERO.owner_name)).toBeInTheDocument();
  });

  it('preserves Idempotency-Key across retryable 503 and rotates after definitive 422', async () => {
    const capturedKeys: string[] = [];
    server.use(
      http.post('*/v1/wallets', ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        return HttpResponse.json(
          { message: 'Service temporarily unavailable' },
          { status: 503, headers: { 'Retry-After': '0' } },
        );
      }),
    );

    const { user } = renderPage();
    await user.click(screen.getByRole('button', { name: 'Create wallet' }));
    const dialog = await screen.findByRole('dialog', { name: 'Create wallet' });
    await user.type(within(dialog).getByLabelText('Label'), 'Idempotent Pool');
    await user.type(within(dialog).getByLabelText('Owner ID'), 'org-idem-01');
    await user.type(within(dialog).getByLabelText('Owner name'), 'Idem Corp');
    await user.type(within(dialog).getByLabelText('Daily transfer limit'), '1000.00');

    // First manual submit exhausts 503 retries
    await user.click(within(dialog).getByRole('button', { name: 'Create wallet' }));
    await within(dialog).findByText('Service temporarily unavailable', undefined, {
      timeout: 5000,
    });
    const firstKey = capturedKeys[0]!;
    expect(firstKey.length).toBeGreaterThan(0);
    expect(capturedKeys.every((k) => k === firstKey)).toBe(true);

    // Second manual submit MUST reuse the exact same key
    await user.click(await within(dialog).findByRole('button', { name: 'Create wallet' }));
    await waitFor(() => expect(capturedKeys.length).toBeGreaterThan(1));
    expect(capturedKeys.every((k) => k === firstKey)).toBe(true);

    // Wait for the retryable 503 submission to settle before replacing the handler
    const readySubmit = await within(dialog).findByRole('button', { name: 'Create wallet' });
    capturedKeys.length = 0;
    server.use(
      http.post('*/v1/wallets', ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        return HttpResponse.json(
          { message: 'Validation failed', field_errors: { daily_limit_minor: ['Too high'] } },
          { status: 422 },
        );
      }),
    );

    await user.click(readySubmit);
    expect(await within(dialog).findByText('Too high')).toBeInTheDocument();
    expect(capturedKeys).toEqual([firstKey]);

    // Edit and resubmit -> MUST send a fresh rotated Idempotency-Key
    const limitInput = within(dialog).getByLabelText('Daily transfer limit');
    await user.clear(limitInput);
    await user.type(limitInput, '500.00');
    server.resetHandlers();
    server.use(
      http.post('*/v1/wallets', ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        return undefined;
      }),
    );
    await user.click(await within(dialog).findByRole('button', { name: 'Create wallet' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(capturedKeys[1]).toBeTruthy();
    expect(capturedKeys[1]).not.toBe(firstKey);
  });

  it('exports selected and server-filtered CSV with UTF-8 BOM and copies shareable report link', async () => {
    const capturedBlobs: Blob[] = [];
    const createObjectURL = vi.fn((obj: Blob | MediaSource) => {
      if (obj instanceof Blob) {
        capturedBlobs.push(obj);
      }
      return 'blob:http://localhost/wallets-export';
    });
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURL,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURL,
      configurable: true,
      writable: true,
    });
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    try {
      const { user } = renderPage('?currency=USD&size=5');
      const writeTextSpy = vi.spyOn(navigator.clipboard, 'writeText');
      await screen.findByRole('grid', { name: 'Wallets' });

      // Bulk selection CSV export
      const expectedUsdTotal = WALLET_FIXTURES.filter((w) => w.currency === 'USD').length;
      await user.click(screen.getByLabelText('Select all wallets on this page'));
      const bulkBtn = screen.getByRole('button', { name: `Export CSV (${expectedUsdTotal})` });
      await user.click(bulkBtn);
      expect(await screen.findByText(`Exported ${expectedUsdTotal} wallets`)).toBeInTheDocument();

      // Server-filtered CSV export
      const exportButton = screen.getByRole('button', { name: 'Export CSV' });
      await waitFor(() => expect(exportButton).toBeEnabled());
      await user.click(exportButton);

      expect(
        await screen.findAllByText(`Exported ${expectedUsdTotal} wallets`),
      ).not.toHaveLength(0);
      await waitFor(() => expect(createObjectURL).toHaveBeenCalledTimes(2));
      expect(anchorClickSpy).toHaveBeenCalledTimes(2);
      expect(capturedBlobs[1]!.type).toBe('text/csv;charset=utf-8;');
      const exportedBytes = await new Promise<Uint8Array>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(capturedBlobs[1]!);
      });
      expect(Array.from(exportedBytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);

      await user.click(screen.getByRole('button', { name: 'Copy report link' }));
      expect(await screen.findByText('Report link copied to clipboard')).toBeInTheDocument();
      expect(writeTextSpy).toHaveBeenCalledWith(
        expect.stringContaining('/wallets?currency=USD&size=5'),
      );
    } finally {
      anchorClickSpy.mockRestore();
    }
  });

  it('resets active filters directly from the empty state CTA', async () => {
    const { user } = renderPage('?search=nonexistent-wallet-code-xyz');
    const emptyHeading = await screen.findByRole('heading', { name: 'No matching wallets' });
    const emptyContainer = emptyHeading.parentElement!;

    await user.click(within(emptyContainer).getByRole('button', { name: 'Reset filters' }));

    expect(await screen.findByText(ACTIVE_NON_ZERO.owner_name)).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('');
  });

  it('passes automated accessibility checks across base page, drawer, editor modals, and confirm dialogs', async () => {
    const { user, baseElement } = renderPage();
    await screen.findByText(ACTIVE_NON_ZERO.owner_name);
    expect((await axe(baseElement)).violations).toEqual([]);

    // Detail drawer
    const drawer = await openDetails(user, ACTIVE_NON_ZERO.wallet_code);
    expect((await axe(baseElement)).violations).toEqual([]);

    // Edit modal
    await user.click(within(drawer).getByRole('button', { name: 'Edit' }));
    const editDialog = await screen.findByRole('dialog', { name: 'Edit wallet' });
    expect((await axe(baseElement)).violations).toEqual([]);
    await user.click(within(editDialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(editDialog).not.toBeInTheDocument());

    // Create modal
    await user.click(screen.getByRole('button', { name: 'Create wallet' }));
    const createDialog = await screen.findByRole('dialog', { name: 'Create wallet' });
    expect((await axe(baseElement)).violations).toEqual([]);
    await user.click(within(createDialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(createDialog).not.toBeInTheDocument());

    // ConfirmDialog
    await user.click(
      screen.getByRole('button', { name: `Freeze ${ACTIVE_NON_ZERO.wallet_code}` }),
    );
    await screen.findByRole('dialog', { name: 'Freeze wallet?' });
    expect((await axe(baseElement)).violations).toEqual([]);
  });
});
