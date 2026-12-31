import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  resetTransactionsStore,
  transactionHandlers,
} from '../features/transactions/testing/transaction-handlers';
import {
  resetWalletsStore,
  walletHandlers,
} from '../features/wallets/testing/wallet-handlers';
import { AppProviders } from '../providers/app-providers';
import { appRoutes } from './app-routes';
import { RouteErrorBoundary, isChunkLoadError } from './route-error-boundary';
import { RouteLoadingFallback } from './route-loading-fallback';

const server = setupServer(...transactionHandlers, ...walletHandlers);
const OriginalRequest = globalThis.Request;
const ENV = {
  apiBaseUrl: 'http://localhost/api',
  enableMocks: false,
  defaultLocale: 'en-US',
  defaultTimeZone: 'UTC',
};

function sanitizeJsdomRequestInit(init?: RequestInit): RequestInit | undefined {
  if (!init?.signal) {
    return init;
  }
  try {
    new OriginalRequest('http://localhost', { signal: init.signal });
    return init;
  } catch {
    const { signal: _ignored, ...rest } = init;
    return rest;
  }
}

beforeAll(() => {
  if (typeof globalThis.CSS?.escape !== 'function') {
    Object.defineProperty(globalThis, 'CSS', {
      value: { escape: (value: string) => value.replace(/([^\w-])/g, '\\$1') },
      configurable: true,
    });
  }
  class JsdomCompatibleRequest extends OriginalRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, sanitizeJsdomRequestInit(init));
    }
  }
  globalThis.Request = JsdomCompatibleRequest;
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => {
  server.resetHandlers();
  resetTransactionsStore();
  resetWalletsStore();
});
afterAll(() => {
  server.close();
  globalThis.Request = OriginalRequest;
});

describe('admin router code splitting', () => {
  it('loads the lazy overview route and navigates to the lazy transactions route', async () => {
    const user = userEvent.setup({ delay: null });
    const memoryRouter = createMemoryRouter(appRoutes, { initialEntries: ['/overview'] });

    render(
      <AppProviders env={ENV}>
        <RouterProvider router={memoryRouter} />
      </AppProviders>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Overview' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Payment rails health')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'View transactions' }));

    expect(
      await screen.findByRole('heading', { name: 'Transactions' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('navigates lazily to the wallets route via the shell nav link', async () => {
    const user = userEvent.setup({ delay: null });
    const memoryRouter = createMemoryRouter(appRoutes, { initialEntries: ['/overview'] });

    render(
      <AppProviders env={ENV}>
        <RouterProvider router={memoryRouter} />
      </AppProviders>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Overview' }, { timeout: 5000 }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Wallets' }));

    expect(
      await screen.findByRole('heading', { name: 'Wallets' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Wallets' })).toHaveAttribute('aria-current', 'page');
  });

  it('detects dynamic import chunk load failures and renders an update prompt', async () => {
    expect(
      isChunkLoadError(
        new TypeError('Failed to fetch dynamically imported module: /assets/overview-route.js'),
      ),
    ).toBe(true);
    expect(isChunkLoadError(new Error('Regular runtime failure'))).toBe(false);

    const brokenRouter = createMemoryRouter(
      [
        {
          path: '/broken',
          hydrateFallbackElement: <RouteLoadingFallback />,
          lazy: () =>
            Promise.reject(
              new TypeError(
                'Failed to fetch dynamically imported module: http://localhost/assets/overview.js',
              ),
            ),
          errorElement: <RouteErrorBoundary />,
        },
      ],
      { initialEntries: ['/broken'] },
    );

    render(
      <AppProviders env={ENV}>
        <RouterProvider router={brokenRouter} />
      </AppProviders>,
    );

    const alert = await screen.findByRole('alert', undefined, { timeout: 5000 });
    expect(alert).toHaveTextContent('Update available');
    expect(alert).toHaveTextContent(
      'A newer version of Wallet Admin is available. Reload the page to continue.',
    );
  });
});
