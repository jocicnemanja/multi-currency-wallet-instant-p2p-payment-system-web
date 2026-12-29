import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { describe, expect, it, vi } from 'vitest';
import { useTheme } from '../../hooks/use-theme';
import { ToastProvider } from '../toast/toast-region';
import { AppShell } from './app-shell';

function Harness({ onPrefetchOverview }: { readonly onPrefetchOverview?: () => void }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <AppShell
      brand="Wallet"
      navItems={[
        { to: '/', label: 'Dashboard', end: true, onPrefetch: onPrefetchOverview },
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
  it('marks the active route, prefetches on hover/focus, and toggles the document theme', async () => {
    const user = userEvent.setup();
    const onPrefetchOverview = vi.fn();
    const { container } = render(
      <MemoryRouter initialEntries={['/transactions']}>
        <ToastProvider>
          <Harness onPrefetchOverview={onPrefetchOverview} />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Transactions' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const dashboardLink = screen.getByRole('link', { name: 'Dashboard' });
    expect(dashboardLink).not.toHaveAttribute('aria-current');

    await user.hover(dashboardLink);
    expect(onPrefetchOverview).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Theme: light' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect((await axe(container)).violations).toEqual([]);
  });
});
