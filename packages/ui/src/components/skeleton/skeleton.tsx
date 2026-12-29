import type { CSSProperties, ReactElement } from 'react';
import styles from './skeleton.module.css';

export type SkeletonVariant = 'text' | 'rect' | 'circle';

export interface SkeletonProps {
  readonly variant?: SkeletonVariant;
  readonly width?: string | number;
  readonly height?: string | number;
  readonly className?: string;
}

export function Skeleton({
  variant = 'text',
  width,
  height,
  className,
}: SkeletonProps): ReactElement {
  const inlineStyle: CSSProperties | undefined =
    width !== undefined || height !== undefined
      ? {
          width,
          height: variant === 'circle' && height === undefined ? width : height,
        }
      : undefined;

  return (
    <div
      aria-hidden="true"
      data-variant={variant}
      style={inlineStyle}
      className={[styles.skeleton, styles[variant], className].filter(Boolean).join(' ')}
    />
  );
}
