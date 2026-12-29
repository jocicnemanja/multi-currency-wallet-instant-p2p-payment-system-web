import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  tags: ['autodocs'],
  argTypes: {
    tone: {
      control: 'select',
      options: ['neutral', 'success', 'warning', 'danger'],
    },
  },
  args: {
    tone: 'neutral',
    children: 'SETTLEMENT',
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllTones: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      <Badge tone="neutral">INVOICE</Badge>
      <Badge tone="success">POSTED</Badge>
      <Badge tone="warning">PENDING</Badge>
      <Badge tone="danger">FAILED</Badge>
    </div>
  ),
};
