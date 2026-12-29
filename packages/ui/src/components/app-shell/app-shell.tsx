import type { ReactElement, ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router';
import type { ThemeMode } from '../../hooks/use-theme';
import { Button } from '../button/button';
import { ToastRegion } from '../toast/toast-region';
import styles from './app-shell.module.css';

export interface AppShellNavItem {
  readonly to: string;
  readonly label: string;
  readonly end?: boolean;
  readonly onPrefetch?: () => void;
}

export interface AppShellProps {
  readonly brand: string;
  readonly navItems: readonly AppShellNavItem[];
  readonly theme: ThemeMode;
  readonly onToggleTheme: () => void;
  readonly children?: ReactNode;
}

export function AppShell({
  brand,
  navItems,
  theme,
  onToggleTheme,
  children,
}: AppShellProps): ReactElement {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.brandGroup}>
          <span className={styles.brand}>{brand}</span>
          <nav className={styles.nav} aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={styles.link}
                onMouseEnter={item.onPrefetch}
                onFocus={item.onPrefetch}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <Button variant="secondary" onPress={onToggleTheme}>
          Theme: {theme}
        </Button>
      </header>
      <main className={styles.main}>{children ?? <Outlet />}</main>
      <ToastRegion />
    </div>
  );
}
