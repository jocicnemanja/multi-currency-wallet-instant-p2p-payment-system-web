import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../badge/badge';
import { DescriptionList } from './description-list';

const meta = {
  title: 'Components/DescriptionList',
  component: DescriptionList,
  tags: ['autodocs'],
  args: {
    items: [
      { label: 'Reference', value: <code>SETTLE-2026-0101</code> },
      { label: 'Counterparty', value: 'Adyen Clearing BV' },
      { label: 'Amount', value: '+€24,500.00' },
      { label: 'Status', value: <Badge tone="success">POSTED</Badge> },
      { label: 'Occurred At', value: '2026-12-28 14:22:00 UTC' },
    ],
  },
} satisfies Meta<typeof DescriptionList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TransactionMetadata: Story = {};
