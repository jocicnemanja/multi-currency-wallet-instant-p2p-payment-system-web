import type { ReactElement } from 'react';
import { formatCurrency, formatLocalDate } from '@repo/utils';
import { Button, Drawer } from '@repo/ui';
import type { Transaction } from '../types/transaction.model';

export interface TransactionDetailsDrawerProps {
  readonly transaction: Transaction | undefined;
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onEdit: (transaction: Transaction) => void;
  readonly onDelete: (id: string) => void;
}

export function TransactionDetailsDrawer({
  transaction,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: TransactionDetailsDrawerProps): ReactElement {
  return (
    <Drawer.Root
      isOpen={isOpen && Boolean(transaction)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <Drawer.Content aria-label="Transaction details">
        <Drawer.Header>{transaction?.referenceCode ?? 'Transaction details'}</Drawer.Header>
        <Drawer.Body>
          {transaction ? (
            <dl style={{ margin: 0, display: 'grid', gap: 'var(--primitive-space-2)' }}>
              <div>
                <dt>Description</dt>
                <dd>{transaction.description}</dd>
              </div>
              <div>
                <dt>Counterparty</dt>
                <dd>{transaction.counterpartyName ?? '—'}</dd>
              </div>
              <div>
                <dt>Amount</dt>
                <dd>{formatCurrency(transaction.amount)}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{transaction.status}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{transaction.category}</dd>
              </div>
              <div>
                <dt>Occurred</dt>
                <dd>{formatLocalDate(transaction.occurredAt)}</dd>
              </div>
            </dl>
          ) : null}
        </Drawer.Body>
        <Drawer.Footer>
          {transaction ? (
            <>
              <Button variant="secondary" onPress={() => onEdit(transaction)}>
                Edit
              </Button>
              <Button variant="danger" onPress={() => onDelete(transaction.id)}>
                Delete
              </Button>
            </>
          ) : null}
          <Button variant="secondary" onPress={onClose}>
            Close
          </Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  );
}
