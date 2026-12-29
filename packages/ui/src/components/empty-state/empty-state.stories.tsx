import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../button/button';
import { EmptyState } from './empty-state';

const meta = {
  title: 'Components/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  args: {
    title: 'No matching transactions',
    description: 'Try adjusting or resetting your search and filter criteria.',
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithResetAction: Story = {
  args: {
    icon: <span>⌕</span>,
    title: 'No matching settlements',
    description: 'No rows match the active currency and status filters.',
    action: <Button variant="secondary">Reset filters</Button>,
  },
};
