import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button/button';
import { PageHeader } from './page-header';

const meta = {
  title: 'Components/PageHeader',
  component: PageHeader,
  tags: ['autodocs'],
  args: {
    title: 'Transactions',
    description: 'Monitor real-time multi-currency ledger settlements and status transitions.',
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithReportActions: Story = {
  args: {
    actions: (
      <>
        <Button variant="ghost">Copy report link</Button>
        <Button variant="secondary">Export CSV</Button>
        <Button variant="primary">Add transaction</Button>
      </>
    ),
  },
};
