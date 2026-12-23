import { useState, type ReactElement } from 'react';
import { NavLink, Outlet } from 'react-router';
import { Button, ToastRegion } from '@repo/ui';
import styles from './app-shell.module.css';

export function AppShell(): ReactElement {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const handleToggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <nav className={styles.nav} aria-label="Main navigation">
          <NavLink to="/" end className={styles.link}>
            Dashboard
          </NavLink>
          <NavLink to="/transactions" className={styles.link}>
            Transactions
          </NavLink>
        </nav>
        <Button variant="secondary" onPress={handleToggleTheme}>
          Theme: {theme}
        </Button>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <ToastRegion />
    </div>
  );
}
