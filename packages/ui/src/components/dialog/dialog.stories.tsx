import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactElement } from 'react';
import { Button } from '../button/button';
import { FormField } from '../form-field/form-field';
import { Dialog } from './dialog';

function ControlledPayoutDialog(): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [currency, setCurrency] = useState('EUR');

  return (
    <>
      <Button variant="primary" onPress={() => setIsOpen(true)}>
        New instant transfer
      </Button>
      <Dialog.Root isOpen={isOpen} onOpenChange={setIsOpen}>
        <Dialog.Content>
          <Dialog.Header>New instant transfer</Dialog.Header>
          <Dialog.Body>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <FormField.Root>
                <FormField.Label htmlFor="dialog-recipient">Recipient</FormField.Label>
                <FormField.Input id="dialog-recipient" defaultValue="Adyen Clearing BV" />
              </FormField.Root>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                <FormField.Root>
                  <FormField.Label htmlFor="dialog-amount">Amount</FormField.Label>
                  <FormField.Input id="dialog-amount" defaultValue="1250.00" />
                </FormField.Root>
                <FormField.Root>
                  <FormField.Label htmlFor="dialog-currency">Currency</FormField.Label>
                  <FormField.Select
                    id="dialog-currency"
                    value={currency}
                    onChange={setCurrency}
                    options={[
                      { value: 'EUR', label: 'EUR' },
                      { value: 'USD', label: 'USD' },
                      { value: 'GBP', label: 'GBP' },
                    ]}
                  />
                </FormField.Root>
              </div>
            </div>
          </Dialog.Body>
          <Dialog.Footer>
            <Button variant="secondary" onPress={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onPress={() => setIsOpen(false)}>
              Submit transfer
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}

const meta = {
  title: 'Overlays/Dialog',
  component: Dialog.Root,
  tags: ['autodocs'],
  args: {
    children: null,
  },
} satisfies Meta<typeof Dialog.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TransferFormModal: Story = {
  render: () => <ControlledPayoutDialog />,
};
