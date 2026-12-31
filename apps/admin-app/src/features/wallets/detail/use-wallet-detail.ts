import { useCallback, useMemo, useRef, useState } from 'react';
import { isApiError } from '@repo/sdk';
import { useToast } from '@repo/ui';
import { useUpdateWalletStatus } from '../api/wallet-mutations';
import { useWalletDetail as useWalletDetailQuery } from '../api/wallet-queries';
import type { Wallet, WalletFormatOptions, WalletStatus } from '../model/wallet';
import { getWalletStatusLabel } from '../model/wallet-display';
import { canCloseWallet, getAvailableWalletStatusAction } from '../model/wallet-policy';
import { toWalletDetailView } from './wallet-detail-presenter';

type StatusConfirmState =
  | {
      readonly action: 'FREEZE';
      readonly wallet: Wallet;
      readonly idempotencyKey: string;
    }
  | {
      readonly action: 'CLOSE';
      readonly wallet: Wallet;
      readonly idempotencyKey: string;
    };

export interface UseWalletDetailOptions {
  readonly formatOptions: WalletFormatOptions;
  readonly knownWallets: readonly Wallet[] | undefined;
  readonly onEdit: (wallet: Wallet) => void;
}

export function useWalletDetail({
  formatOptions,
  knownWallets,
  onEdit,
}: UseWalletDetailOptions) {
  const { showToast } = useToast();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<StatusConfirmState | null>(null);
  const [isStatusPending, setStatusPending] = useState(false);

  const inFlightRef = useRef(false);
  const unfreezeKeysRef = useRef<Map<string, string>>(new Map());

  const { mutateAsync: updateStatusAsync } = useUpdateWalletStatus();

  const detailQuery = useWalletDetailQuery(
    activeId,
    knownWallets?.find((wallet) => wallet.id === activeId),
  );
  const activeWallet = activeId ? detailQuery.data : undefined;

  const walletView = useMemo(
    () => (activeWallet ? toWalletDetailView(activeWallet, formatOptions) : undefined),
    [activeWallet, formatOptions],
  );

  const toggleStatus = useCallback(() => {
    if (!activeWallet) {
      return;
    }
    const action = getAvailableWalletStatusAction(activeWallet.status);
    if (!action) {
      return;
    }
    if (action.requiresConfirmation) {
      setStatusConfirm({
        action: 'FREEZE',
        wallet: activeWallet,
        idempotencyKey: crypto.randomUUID(),
      });
      return;
    }
    if (inFlightRef.current) {
      return;
    }

    const existingKey = unfreezeKeysRef.current.get(activeWallet.id);
    const idempotencyKey = existingKey ?? crypto.randomUUID();
    if (!existingKey) {
      unfreezeKeysRef.current.set(activeWallet.id, idempotencyKey);
    }

    inFlightRef.current = true;
    setStatusPending(true);
    void updateStatusAsync({ id: activeWallet.id, status: action.nextStatus, idempotencyKey })
      .then((updated) => {
        unfreezeKeysRef.current.delete(activeWallet.id);
        showToast({
          title: `Wallet status updated to ${getWalletStatusLabel(updated.status)}`,
          variant: 'success',
        });
      })
      .catch((error: unknown) => {
        if (isApiError(error) && !error.isRetryable) {
          unfreezeKeysRef.current.delete(activeWallet.id);
        }
        showToast({
          title: 'Failed to update wallet status',
          description: error instanceof Error ? error.message : undefined,
          variant: 'danger',
        });
      })
      .finally(() => {
        inFlightRef.current = false;
        setStatusPending(false);
      });
  }, [activeWallet, showToast, updateStatusAsync]);

  const requestCloseWallet = useCallback(() => {
    if (!activeWallet || !canCloseWallet(activeWallet)) {
      return;
    }
    // Keep activeId set so the drawer stays open underneath ConfirmDialog.
    setStatusConfirm({
      action: 'CLOSE',
      wallet: activeWallet,
      idempotencyKey: crypto.randomUUID(),
    });
  }, [activeWallet]);

  const confirmStatusAction = useCallback(() => {
    if (!statusConfirm || inFlightRef.current) {
      return;
    }
    const targetStatus: WalletStatus = statusConfirm.action === 'CLOSE' ? 'CLOSED' : 'FROZEN';
    const { wallet, idempotencyKey } = statusConfirm;
    inFlightRef.current = true;
    setStatusPending(true);

    void updateStatusAsync({ id: wallet.id, status: targetStatus, idempotencyKey })
      .then((updated) => {
        setStatusConfirm(null);
        showToast({
          title:
            statusConfirm.action === 'CLOSE'
              ? `Wallet ${updated.walletCode} closed`
              : `Wallet status updated to ${getWalletStatusLabel(updated.status)}`,
          variant: statusConfirm.action === 'CLOSE' ? 'info' : 'success',
        });
      })
      .catch((error: unknown) => {
        if (isApiError(error) && !error.isRetryable) {
          setStatusConfirm(null);
        }
        showToast({
          title:
            statusConfirm.action === 'CLOSE'
              ? 'Failed to close wallet'
              : 'Failed to freeze wallet',
          description: error instanceof Error ? error.message : undefined,
          variant: 'danger',
        });
      })
      .finally(() => {
        inFlightRef.current = false;
        setStatusPending(false);
      });
  }, [showToast, statusConfirm, updateStatusAsync]);

  const cancelStatusAction = useCallback(() => {
    if (inFlightRef.current) {
      return;
    }
    setStatusConfirm(null);
  }, []);

  const confirmDialogProps = useMemo(() => {
    if (!statusConfirm) {
      return {
        isOpen: false,
        title: 'Confirm wallet action',
        description: '',
        confirmLabel: 'Confirm',
        isPending: false,
        onConfirm: confirmStatusAction,
        onCancel: cancelStatusAction,
      };
    }
    if (statusConfirm.action === 'CLOSE') {
      return {
        isOpen: true,
        title: 'Close wallet permanently?',
        description: `Closing ${statusConfirm.wallet.walletCode} is permanent and cannot be undone. Closed wallets cannot be reopened or edited.`,
        confirmLabel: 'Close wallet',
        isPending: isStatusPending,
        onConfirm: confirmStatusAction,
        onCancel: cancelStatusAction,
      };
    }
    return {
      isOpen: true,
      title: 'Freeze wallet?',
      description: `Freezing ${statusConfirm.wallet.walletCode} immediately halts outbound transfers until unfrozen.`,
      confirmLabel: 'Freeze wallet',
      isPending: isStatusPending,
      onConfirm: confirmStatusAction,
      onCancel: cancelStatusAction,
    };
  }, [cancelStatusAction, confirmStatusAction, isStatusPending, statusConfirm]);

  return {
    inspect: setActiveId,
    drawer: {
      isOpen: activeWallet !== undefined,
      wallet: walletView,
      isStatusPending,
      onClose: () => setActiveId(null),
      onToggleStatus: toggleStatus,
      onEdit: () => {
        if (activeWallet) {
          setActiveId(null);
          onEdit(activeWallet);
        }
      },
      onRequestCloseWallet: requestCloseWallet,
    },
    statusConfirm: confirmDialogProps,
  };
}
