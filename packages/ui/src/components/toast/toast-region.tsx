import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Button } from '../button/button';
import styles from './toast-region.module.css';

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

export interface ToastInput {
  readonly title: string;
  readonly description?: string;
  readonly variant?: ToastVariant;
  readonly timeoutMs?: number;
}

interface ToastItem extends ToastInput {
  readonly id: string;
}

interface ToastActions {
  showToast(toast: ToastInput): void;
  dismissToast(id: string): void;
}

const ToastStateContext = createContext<readonly ToastItem[] | null>(null);
const ToastActionsContext = createContext<ToastActions | null>(null);

export function ToastProvider({ children }: { readonly children: ReactNode }): ReactElement {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer !== undefined) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: ToastInput) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { ...toast, id }]);
      const timeoutMs = toast.timeoutMs ?? 4000;
      if (timeoutMs > 0) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, timeoutMs);
        timersRef.current.set(id, timer);
      }
    },
    [],
  );

  const actions = useMemo<ToastActions>(
    () => ({ showToast, dismissToast }),
    [dismissToast, showToast],
  );

  return (
    <ToastActionsContext value={actions}>
      <ToastStateContext value={toasts}>{children}</ToastStateContext>
    </ToastActionsContext>
  );
}

export function useToast(): ToastActions {
  const actions = use(ToastActionsContext);
  if (!actions) {
    throw new Error('useToast must be used inside a <ToastProvider>.');
  }
  return actions;
}

export function ToastRegion(): ReactElement | null {
  const toasts = use(ToastStateContext);
  const actions = use(ToastActionsContext);
  if (!toasts || !actions || toasts.length === 0) {
    return null;
  }

  return (
    <div className={styles.region} role="region" aria-label="Notifications" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={[styles.toast, styles[toast.variant ?? 'info']].filter(Boolean).join(' ')}
        >
          <div className={styles.content}>
            <strong className={styles.title}>{toast.title}</strong>
            {toast.description ? <p className={styles.description}>{toast.description}</p> : null}
          </div>
          <Button
            variant="ghost"
            aria-label={`Dismiss ${toast.title}`}
            onPress={() => actions.dismissToast(toast.id)}
          >
            ×
          </Button>
        </div>
      ))}
    </div>
  );
}
