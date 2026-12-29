import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactElement } from 'react';
import { Badge } from '../badge/badge';
import { Button } from '../button/button';
import { DescriptionList } from '../description-list/description-list';
import { Drawer } from './drawer';

function InspectionDrawerDemo(): ReactElement {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button variant="secondary" onPress={() => setIsOpen(true)}>
        Inspect SETTLE-2026-0101
      </Button>
      <Drawer.Root isOpen={isOpen} onOpenChange={setIsOpen}>
        <Drawer.Content>
          <Drawer.Header>Transaction details</Drawer.Header>
          <Drawer.Body>
            <DescriptionList
              items={[
                { label: 'Reference', value: <code>SETTLE-2026-0101</code> },
                { label: 'Counterparty', value: 'Adyen Clearing BV' },
                { label: 'Amount', value: '+€24,500.00' },
                { label: 'Status', value: <Badge tone="success">POSTED</Badge> },
                { label: 'Idempotency Key', value: <code>idem_9f82c41a</code> },
              ]}
            />
          </Drawer.Body>
          <Drawer.Footer>
            <Button variant="secondary" onPress={() => setIsOpen(false)}>
              Close
            </Button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
    </>
  );
}

const meta = {
  title: 'Overlays/Drawer',
  component: Drawer.Root,
  tags: ['autodocs'],
  args: {
    children: null,
  },
} satisfies Meta<typeof Drawer.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TransactionDetailDrawer: Story = {
  render: () => <InspectionDrawerDemo />,
};
