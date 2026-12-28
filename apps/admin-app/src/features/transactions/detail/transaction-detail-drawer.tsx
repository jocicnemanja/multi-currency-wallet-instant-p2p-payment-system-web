import type { ReactElement } from 'react';
import { Badge, Button, DescriptionList, Drawer } from '@repo/ui';
import type { TransactionDetailView } from './transaction-detail-presenter';

export interface TransactionDetailDrawerProps {
  readonly isOpen: boolean;
  readonly transaction: TransactionDetailView | undefined;
  readonly isStatusPending: boolean;
  readonly onClose: () => void;
  readonly onAdvanceStatus: () => void;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
}

export function TransactionDetailDrawer({
  isOpen,
  transaction,
  isStatusPending,
  onClose,
  onAdvanceStatus,
  onEdit,
  onDelete,
}: TransactionDetailDrawerProps): ReactElement {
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
                { label: 'Occurred', value: transaction.occurredAtLabel },
                { label: 'Recorded', value: transaction.recordedAtLabel },
              ]}
            />
          ) : null}
        </Drawer.Body>
        <Drawer.Footer>
          {transaction?.statusActionLabel ? (
            <Button variant="primary" isDisabled={isStatusPending} onPress={onAdvanceStatus}>
              {isStatusPending ? 'Saving…' : transaction.statusActionLabel}
            </Button>
          ) : null}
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
