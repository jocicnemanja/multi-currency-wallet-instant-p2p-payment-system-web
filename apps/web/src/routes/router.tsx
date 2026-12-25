import { createBrowserRouter } from 'react-router';
import { RootLayout } from '../layouts/root-layout';
import { RouteErrorBoundary } from './route-error-boundary';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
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
