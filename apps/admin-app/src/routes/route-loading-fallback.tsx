import type { ReactElement } from 'react';
import styles from './route-loading-fallback.module.css';

export function RouteLoadingFallback(): ReactElement {
  return (
    <div role="status" aria-live="polite" className={styles.fallback}>
      Loading workspace…
    </div>
  );
}
