import type { ReactElement } from 'react';
import { Badge, Button, DescriptionList, Drawer } from '@repo/ui';
import styles from './wallet-detail.module.css';
import type { WalletDetailView } from './wallet-detail-presenter';

const CLOSE_HINT_ID = 'wallet-close-hint';

export interface WalletDetailDrawerProps {
  readonly isOpen: boolean;
  readonly wallet: WalletDetailView | undefined;
  readonly isStatusPending: boolean;
  readonly onClose: () => void;
  readonly onToggleStatus: () => void;
  readonly onEdit: () => void;
  readonly onRequestCloseWallet: () => void;
}

export function WalletDetailDrawer({
  isOpen,
  wallet,
  isStatusPending,
  onClose,
  onToggleStatus,
  onEdit,
  onRequestCloseWallet,
}: WalletDetailDrawerProps): ReactElement {
  const showCloseHint = Boolean(
    wallet && wallet.status !== 'CLOSED' && wallet.closeBlockerReason,
  );

  return (
    <Drawer.Root
      isOpen={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <Drawer.Content aria-label="Wallet details">
        <Drawer.Header>{wallet?.walletCode}</Drawer.Header>
        <Drawer.Body>
          {wallet ? (
            <>
              <DescriptionList
                items={[
                  { label: 'Label', value: wallet.label },
                  { label: 'Owner', value: wallet.ownerName },
                  {
                    label: 'Owner ID',
                    value: <span className={styles.tabular}>{wallet.ownerId}</span>,
                  },
                  {
                    label: 'Account type',
                    value: <Badge tone={wallet.accountTypeTone}>{wallet.accountTypeLabel}</Badge>,
                  },
                  { label: 'Currency', value: wallet.currency },
                  {
                    label: 'Available balance',
                    value: <span className={styles.tabular}>{wallet.availableBalanceLabel}</span>,
                  },
                  {
                    label: 'Reserved balance',
                    value: <span className={styles.tabular}>{wallet.reservedBalanceLabel}</span>,
                  },
                  {
                    label: 'Total balance',
                    value: <span className={styles.tabular}>{wallet.totalBalanceLabel}</span>,
                  },
                  {
                    label: 'Daily transfer limit',
                    value: <span className={styles.tabular}>{wallet.dailyLimitLabel}</span>,
                  },
                  {
                    label: 'Status',
                    value: <Badge tone={wallet.statusTone}>{wallet.statusLabel}</Badge>,
                  },
                  { label: 'Created', value: wallet.createdAtLabel },
                  { label: 'Last updated', value: wallet.updatedAtLabel },
                ]}
              />
              {showCloseHint ? (
                <p id={CLOSE_HINT_ID} className={styles.closeHint}>
                  {wallet.closeBlockerReason}
                </p>
              ) : null}
            </>
          ) : null}
        </Drawer.Body>
        <Drawer.Footer>
          {wallet?.statusActionLabel ? (
            <Button variant="primary" isDisabled={isStatusPending} onPress={onToggleStatus}>
              {isStatusPending ? 'Saving…' : wallet.statusActionLabel}
            </Button>
          ) : null}
          {wallet?.canEdit ? (
            <Button variant="secondary" onPress={onEdit}>
              Edit
            </Button>
          ) : null}
          {wallet && wallet.status !== 'CLOSED' ? (
            <Button
              variant="danger"
              isDisabled={!wallet.canClose || isStatusPending}
              aria-describedby={showCloseHint ? CLOSE_HINT_ID : undefined}
              onPress={onRequestCloseWallet}
            >
              Close wallet
            </Button>
          ) : null}
          <Button variant="secondary" onPress={onClose}>
            Close
          </Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  );
}
