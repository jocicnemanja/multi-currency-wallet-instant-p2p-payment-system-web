import { Navigate, type RouteObject } from 'react-router';
import { RootLayout } from '../layouts/root-layout';
import { RouteErrorBoundary } from './route-error-boundary';
import { RouteLoadingFallback } from './route-loading-fallback';
import { loadOverviewRoute, loadTransactionsRoute, loadWalletsRoute } from './route-modules';

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <RootLayout />,
    hydrateFallbackElement: <RouteLoadingFallback />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        index: true,
        element: <Navigate to="/transactions" replace />,
      },
      {
        path: 'overview',
        lazy: loadOverviewRoute,
        errorElement: <RouteErrorBoundary />,
      },
      {
        path: 'transactions',
        lazy: loadTransactionsRoute,
        errorElement: <RouteErrorBoundary />,
      },
      {
        path: 'wallets',
        lazy: loadWalletsRoute,
        errorElement: <RouteErrorBoundary />,
      },
      {
        path: '*',
        element: <Navigate to="/transactions" replace />,
      },
    ],
  },
];
