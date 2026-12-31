import type { ReactElement } from 'react';
import { AppShell, useTheme, type AppShellNavItem } from '@repo/ui';
import {
  prefetchOverviewRoute,
  prefetchTransactionsRoute,
  prefetchWalletsRoute,
} from '../routes/route-modules';

const NAV_ITEMS: readonly AppShellNavItem[] = [
  { to: '/overview', label: 'Overview', onPrefetch: prefetchOverviewRoute },
  { to: '/transactions', label: 'Transactions', onPrefetch: prefetchTransactionsRoute },
  { to: '/wallets', label: 'Wallets', onPrefetch: prefetchWalletsRoute },
];

export function RootLayout(): ReactElement {
  const { theme, toggleTheme } = useTheme();
  return (
    <AppShell brand="Wallet Admin" navItems={NAV_ITEMS} theme={theme} onToggleTheme={toggleTheme} />
  );
}
