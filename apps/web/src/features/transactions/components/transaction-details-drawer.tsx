import type { ReactElement } from 'react';
import { Badge, Button, DescriptionList, Drawer } from '@repo/ui';
import type { TransactionRowView } from '../types/transaction.types';

export interface TransactionDetailsDrawerProps {
  readonly isOpen: boolean;
  readonly transaction: TransactionRowView | undefined;
  readonly onClose: () => void;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
}

export function TransactionDetailsDrawer({
  isOpen,
  transaction,
  onClose,
  onEdit,
  onDelete,
}: TransactionDetailsDrawerProps): ReactElement {
  return (
    <Drawer.Root
      isOpen={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <Drawer.Content aria-label="Transaction details">
        <Drawer.Header>{transaction?.referenceCode}</Drawer.Header>
        <Drawer.Body>
          {transaction ? (
            <DescriptionList
              items={[
                { label: 'Description', value: transaction.description },
                { label: 'Counterparty', value: transaction.counterparty },
                { label: 'Direction', value: transaction.directionLabel },
                { label: 'Amount', value: transaction.amountLabel },
                {
                  label: 'Status',
                  value: <Badge tone={transaction.statusTone}>{transaction.statusLabel}</Badge>,
                },
                { label: 'Category', value: transaction.categoryLabel },
                { label: 'Occurred', value: transaction.dateLabel },
              ]}
            />
          ) : null}
        </Drawer.Body>
        <Drawer.Footer>
          <Button variant="secondary" onPress={onEdit}>
            Edit
          </Button>
          <Button variant="danger" onPress={onDelete}>
            Delete
          </Button>
          <Button variant="secondary" onPress={onClose}>
            Close
          </Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  );
}
