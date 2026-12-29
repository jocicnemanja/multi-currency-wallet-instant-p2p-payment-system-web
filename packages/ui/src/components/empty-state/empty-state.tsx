import type { ReactElement, ReactNode } from 'react';
import styles from './empty-state.module.css';

export interface EmptyStateProps {
  readonly title?: string;
  readonly description?: string;
  readonly icon?: ReactNode;
  readonly action?: ReactNode;
  readonly role?: 'status' | 'alert' | 'region';
  readonly className?: string;
}

export function EmptyState({
  title = 'No results found',
  description,
  icon,
  action,
  role = 'status',
  className,
}: EmptyStateProps): ReactElement {
  return (
    <div role={role} className={[styles.root, className].filter(Boolean).join(' ')}>
      {icon ? (
        <div className={styles.icon} aria-hidden="true">
          {icon}
        </div>
      ) : null}
      <h3 className={styles.title}>{title}</h3>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
