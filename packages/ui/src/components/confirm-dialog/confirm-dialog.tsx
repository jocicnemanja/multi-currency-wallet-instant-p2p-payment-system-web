import type { ReactElement } from 'react';
import { Button } from '../button/button';
import { Dialog } from '../dialog/dialog';
import styles from './confirm-dialog.module.css';

export interface ConfirmDialogProps {
  readonly isOpen: boolean;
  readonly title: string;
  readonly description: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly variant?: 'primary' | 'danger';
  readonly isPending?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  isPending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps): ReactElement {
  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) {
          onCancel();
        }
      }}
    >
      <Dialog.Content aria-label={title}>
        <Dialog.Header>{title}</Dialog.Header>
        <Dialog.Body>
          <p className={styles.description}>{description}</p>
        </Dialog.Body>
        <Dialog.Footer>
          <Button variant="secondary" isDisabled={isPending} onPress={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={variant} isDisabled={isPending} onPress={onConfirm}>
            {confirmLabel}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
