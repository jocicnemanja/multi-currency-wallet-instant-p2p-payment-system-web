import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactElement } from 'react';
import { FormField } from './form-field';

function ValidatedFieldDemo(): ReactElement {
  const [currency, setCurrency] = useState('EUR');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '24rem' }}>
      <FormField.Root>
        <FormField.Label htmlFor="story-desc">Description</FormField.Label>
        <FormField.Input
          id="story-desc"
          placeholder="Quarterly merchant settlement"
          aria-describedby="story-desc-hint"
        />
        <FormField.Hint id="story-desc-hint">
          Appears on external reconciliation statements.
        </FormField.Hint>
      </FormField.Root>

      <FormField.Root isInvalid>
        <FormField.Label htmlFor="story-amount">Amount</FormField.Label>
        <FormField.Input
          id="story-amount"
          defaultValue="-50.00"
          isInvalid
          aria-describedby="story-amount-error"
        />
        <FormField.Error id="story-amount-error" message="Enter a valid positive amount." />
      </FormField.Root>

      <FormField.Root>
        <FormField.Label htmlFor="story-currency">Settlement Currency</FormField.Label>
        <FormField.Select
          id="story-currency"
          value={currency}
          onChange={setCurrency}
          options={[
            { value: 'EUR', label: 'EUR — Euro' },
            { value: 'USD', label: 'USD — US Dollar' },
            { value: 'GBP', label: 'GBP — British Pound' },
            { value: 'JPY', label: 'JPY — Japanese Yen' },
          ]}
        />
      </FormField.Root>
    </div>
  );
}

const meta = {
  title: 'Components/FormField',
  component: FormField.Root,
  tags: ['autodocs'],
  args: {
    children: null,
  },
} satisfies Meta<typeof FormField.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

export const StatesAndSelect: Story = {
  render: () => <ValidatedFieldDemo />,
};
