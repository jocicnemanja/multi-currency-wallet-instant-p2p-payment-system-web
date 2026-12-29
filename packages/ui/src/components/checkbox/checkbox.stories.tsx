import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox } from './checkbox';

const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  args: {
    children: 'Require dual approval for payouts above €10,000',
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = {
  args: {
    defaultSelected: true,
    children: 'Include settled transactions in daily CSV export',
  },
};

export const Indeterminate: Story = {
  args: {
    isIndeterminate: true,
    children: '2 of 5 settlement batches selected',
  },
};
