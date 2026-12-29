import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import type { ThemeMode } from '../../hooks/use-theme';
import { Card } from '../card/card';
import { ToastProvider } from '../toast/toast-region';
import { AppShell } from './app-shell';

function AppShellDemo(): ReactElement {
  const [theme, setTheme] = useState<ThemeMode>('light');

  return (
    <MemoryRouter initialEntries={['/transactions']}>
      <ToastProvider>
        <AppShell
          brand="PayGrid Back-Office"
          navItems={[
            { to: '/', label: 'Overview', end: true },
            { to: '/transactions', label: 'Transactions' },
            { to: '/settlements', label: 'Settlements' },
          ]}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        >
          <Card.Root>
            <Card.Header>Operations Workspace</Card.Header>
            <Card.Body>
              Route content renders inside the accessible landmark shell with built-in navigation
              and toast notifications.
            </Card.Body>
          </Card.Root>
        </AppShell>
      </ToastProvider>
    </MemoryRouter>
  );
}

const meta = {
  title: 'Components/AppShell',
  component: AppShell,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    brand: 'PayGrid Back-Office',
    navItems: [],
    theme: 'light',
    onToggleTheme: () => {},
  },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BackOfficeLayout: Story = {
  render: () => <AppShellDemo />,
};
