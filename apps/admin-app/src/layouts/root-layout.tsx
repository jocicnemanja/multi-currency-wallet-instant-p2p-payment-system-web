import type { ReactElement } from 'react';
import { AppShell, useTheme, type AppShellNavItem } from '@repo/ui';

const NAV_ITEMS: readonly AppShellNavItem[] = [{ to: '/transactions', label: 'Transactions' }];

export function RootLayout(): ReactElement {
  const { theme, toggleTheme } = useTheme();
  return (
    <AppShell brand="Wallet Admin" navItems={NAV_ITEMS} theme={theme} onToggleTheme={toggleTheme} />
  );
}
