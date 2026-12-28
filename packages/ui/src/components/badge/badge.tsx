import type { ReactElement, ReactNode } from 'react';
import type { Tone } from '../../types/primitives';
import styles from './badge.module.css';

export interface BadgeProps {
  readonly tone?: Tone;
  readonly children: ReactNode;
  readonly className?: string;
}

export function Badge({ tone = 'neutral', children, className }: BadgeProps): ReactElement {
  return (
    <span className={[styles.badge, styles[tone], className].filter(Boolean).join(' ')}>
      {children}
    </span>
  );
}
