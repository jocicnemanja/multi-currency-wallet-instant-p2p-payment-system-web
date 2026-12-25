import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import { useTheme } from '../../hooks/use-theme';
import { ToastProvider } from '../toast/toast-region';
import { AppShell } from './app-shell';

function Harness() {
  const { theme, toggleTheme } = useTheme();
  return (
    <AppShell
      brand="Wallet"
      navItems={[
        { to: '/', label: 'Dashboard', end: true },
        { to: '/transactions', label: 'Transactions' },
      ]}
      theme={theme}
      onToggleTheme={toggleTheme}
    >
      <h1>Content</h1>
    </AppShell>
  );
}

describe('AppShell', () => {
  it('marks the active route and toggles the document theme', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter initialEntries={['/transactions']}>
        <ToastProvider>
          <Harness />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');

    await user.click(screen.getByRole('button', { name: 'Theme: light' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect((await axe(container)).violations).toEqual([]);
  });
});
