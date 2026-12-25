import type { ReactElement } from 'react';
import { AppShell, useTheme, type AppShellNavItem } from '@repo/ui';

const NAV_ITEMS: readonly AppShellNavItem[] = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/transactions', label: 'Transactions' },
];

export function RootLayout(): ReactElement {
  const { theme, toggleTheme } = useTheme();
  return <AppShell brand="Wallet" navItems={NAV_ITEMS} theme={theme} onToggleTheme={toggleTheme} />;
}
