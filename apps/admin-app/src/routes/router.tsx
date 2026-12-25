import { createBrowserRouter, Navigate } from 'react-router';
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
        element: <Navigate to="/transactions" replace />,
      },
      {
        path: 'transactions',
        lazy: () => import('./transactions-route'),
        errorElement: <RouteErrorBoundary />,
      },
      {
        path: '*',
        element: <Navigate to="/transactions" replace />,
      },
    ],
  },
]);
