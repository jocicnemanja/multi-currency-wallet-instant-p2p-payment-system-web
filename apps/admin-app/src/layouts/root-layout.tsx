import type { ReactElement } from 'react';
import { AppShell, useTheme, type AppShellNavItem } from '@repo/ui';
import { prefetchOverviewRoute, prefetchTransactionsRoute } from '../routes/route-modules';

const NAV_ITEMS: readonly AppShellNavItem[] = [
  { to: '/overview', label: 'Overview', onPrefetch: prefetchOverviewRoute },
  { to: '/transactions', label: 'Transactions', onPrefetch: prefetchTransactionsRoute },
];

export function RootLayout(): ReactElement {
  const { theme, toggleTheme } = useTheme();
  return (
    <AppShell brand="Wallet Admin" navItems={NAV_ITEMS} theme={theme} onToggleTheme={toggleTheme} />
  );
}
