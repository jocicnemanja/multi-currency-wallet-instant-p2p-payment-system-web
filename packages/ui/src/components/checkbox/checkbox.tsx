import {
  Checkbox as AriaCheckbox,
  type CheckboxProps as AriaCheckboxProps,
} from 'react-aria-components';
import type { ReactElement, ReactNode } from 'react';
import styles from './checkbox.module.css';

export interface CheckboxProps extends Omit<AriaCheckboxProps, 'className' | 'children'> {
  readonly className?: string;
  readonly children?: ReactNode;
}

export function Checkbox({ className, children, ...props }: CheckboxProps): ReactElement {
  const classes = [styles.checkbox, className].filter(Boolean).join(' ');
  return (
    <AriaCheckbox {...props} className={classes}>
      {({ isSelected, isIndeterminate }) => (
        <>
          <span className={styles.indicator} aria-hidden="true">
            {isIndeterminate ? '–' : isSelected ? '✓' : ''}
          </span>
          {children ? <span>{children}</span> : null}
        </>
      )}
    </AriaCheckbox>
  );
}
