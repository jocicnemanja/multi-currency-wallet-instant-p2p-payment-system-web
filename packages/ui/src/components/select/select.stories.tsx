import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactElement } from 'react';
import { Select } from './select';

const CURRENCY_OPTIONS = [
  { value: '', label: 'All currencies' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'GBP', label: 'GBP — British Pound' },
  { value: 'JPY', label: 'JPY — Japanese Yen' },
] as const;

function ControlledSelectDemo(): ReactElement {
  const [currency, setCurrency] = useState('EUR');

  return (
    <div style={{ maxWidth: '16rem' }}>
      <Select
        aria-label="Settlement currency"
        options={CURRENCY_OPTIONS}
        value={currency}
        onChange={setCurrency}
      />
    </div>
  );
}

const meta = {
  title: 'Components/Select',
  component: Select,
  tags: ['autodocs'],
  args: {
    'aria-label': 'Settlement currency',
    options: CURRENCY_OPTIONS,
    value: 'EUR',
    onChange: () => {},
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CurrencyPicker: Story = {
  render: () => <ControlledSelectDemo />,
};
