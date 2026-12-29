import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactElement } from 'react';
import { Button } from '../button/button';
import { ConfirmDialog } from './confirm-dialog';

function ConfirmReverseDemo(): ReactElement {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button variant="danger" onPress={() => setIsOpen(true)}>
        Reverse settlement
      </Button>
      <ConfirmDialog
        isOpen={isOpen}
        title="Reverse posted settlement?"
        description="An offsetting reversal entry will be appended to the ledger. Posted entries are immutable and cannot be deleted."
        confirmLabel="Confirm reversal"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={() => setIsOpen(false)}
        onCancel={() => setIsOpen(false)}
      />
    </>
  );
}

const meta = {
  title: 'Overlays/ConfirmDialog',
  component: ConfirmDialog,
  tags: ['autodocs'],
  args: {
    isOpen: false,
    title: 'Confirm action',
    description: 'Are you sure you want to proceed?',
    onConfirm: () => {},
    onCancel: () => {},
  },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DestructiveConfirmation: Story = {
  render: () => <ConfirmReverseDemo />,
};
