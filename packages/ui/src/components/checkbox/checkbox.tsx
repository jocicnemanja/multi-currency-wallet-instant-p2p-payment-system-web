import {
  Checkbox as AriaCheckbox,
  CheckboxContext,
  useSlottedContext,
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
  const contextProps = useSlottedContext(CheckboxContext, props.slot);
  const hasExplicitAriaLabel = Boolean(props['aria-label']);

  if (hasExplicitAriaLabel && contextProps) {
    const { 'aria-labelledby': _ignoredLabelledBy, slot: _ignoredContextSlot, ...restContext } =
      contextProps;
    const { slot: _ignoredPropSlot, ...restProps } = props;

    return (
      <CheckboxContext value={null}>
        <AriaCheckbox {...restContext} {...restProps} className={classes}>
          {({ isSelected, isIndeterminate }) => (
            <>
              <span className={styles.indicator} aria-hidden="true">
                {isIndeterminate ? '–' : isSelected ? '✓' : ''}
              </span>
              {children ? <span>{children}</span> : null}
            </>
          )}
        </AriaCheckbox>
      </CheckboxContext>
    );
  }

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
