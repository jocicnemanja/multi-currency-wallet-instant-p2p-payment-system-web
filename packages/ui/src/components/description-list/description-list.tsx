import type { ReactElement, ReactNode } from 'react';
import styles from './description-list.module.css';

export interface DescriptionListItem {
  readonly label: string;
  readonly value: ReactNode;
}

export interface DescriptionListProps {
  readonly items: readonly DescriptionListItem[];
  readonly className?: string;
}

export function DescriptionList({ items, className }: DescriptionListProps): ReactElement {
  return (
    <dl className={[styles.list, className].filter(Boolean).join(' ')}>
      {items.map((item) => (
        <div key={item.label} className={styles.row}>
          <dt className={styles.term}>{item.label}</dt>
          <dd className={styles.value}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
