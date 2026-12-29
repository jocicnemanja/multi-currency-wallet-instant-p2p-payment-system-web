import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactElement } from 'react';
import { Button } from '../button/button';
import { ToastProvider, ToastRegion, useToast } from './toast-region';

function ToastTriggers(): ReactElement {
  const { showToast } = useToast();

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
      <Button
        variant="secondary"
        onPress={() =>
          showToast({
            title: 'Exported 42 transactions',
            description: 'transactions-filtered-2026-12-29.csv downloaded.',
            variant: 'success',
          })
        }
      >
        Trigger Success Toast
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          showToast({
            title: 'Report link copied to clipboard',
            variant: 'info',
          })
        }
      >
        Trigger Info Toast
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          showToast({
            title: 'Rate limit approaching',
            description: 'Batch export throttled to 10 requests/minute.',
            variant: 'warning',
          })
        }
      >
        Trigger Warning Toast
      </Button>
      <Button
        variant="danger"
        onPress={() =>
          showToast({
            title: 'Failed to update status',
            description: 'Invalid transition from REVERSED to POSTED.',
            variant: 'danger',
          })
        }
      >
        Trigger Danger Toast
      </Button>
    </div>
  );
}

const meta = {
  title: 'Overlays/ToastRegion',
  component: ToastRegion,
  tags: ['autodocs'],
} satisfies Meta<typeof ToastRegion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NotificationVariants: Story = {
  render: () => (
    <ToastProvider>
      <ToastTriggers />
      <ToastRegion />
    </ToastProvider>
  ),
};
