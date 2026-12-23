import { createBrowserRouter } from 'react-router';
import { AppShell } from '../layouts/app-shell';
import { RouteErrorBoundary } from './route-error-boundary';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        index: true,
        lazy: () => import('./dashboard-route'),
        errorElement: <RouteErrorBoundary />,
      },
      {
        path: 'transactions',
        lazy: () => import('./transactions-route'),
        errorElement: <RouteErrorBoundary />,
      },
    ],
  },
]);
