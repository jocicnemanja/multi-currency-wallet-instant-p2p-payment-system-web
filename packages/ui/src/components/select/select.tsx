import type { ReactElement, Ref } from 'react';
import {
  Button as AriaButton,
  ListBox,
  ListBoxItem,
  Popover,
  Select as AriaSelect,
  SelectValue,
} from 'react-aria-components';
import type { SelectOption } from '../../types/primitives';
import styles from './select.module.css';

export interface SelectProps {
  readonly options: readonly SelectOption[];
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onBlur?: () => void;
  /** Applied to the trigger button so a label's `htmlFor` can target it. */
  readonly id?: string;
  /** Points at the trigger button, e.g. for focusing an invalid field. */
  readonly ref?: Ref<HTMLButtonElement>;
  readonly isInvalid?: boolean;
  readonly isDisabled?: boolean;
  readonly className?: string;
  readonly 'aria-label'?: string;
  readonly 'aria-labelledby'?: string;
  readonly 'aria-describedby'?: string;
}

// Options may use an empty value ("All ..."), which is not a safe collection key on its own.
const KEY_PREFIX = 'option:';
const toKey = (value: string) => `${KEY_PREFIX}${value}`;

export function Select({
  options,
  value,
  onChange,
  onBlur,
  id,
  ref,
  className,
  ...props
}: SelectProps): ReactElement {
  return (
    <AriaSelect
      {...props}
      validationBehavior="aria"
      className={[styles.root, className].filter(Boolean).join(' ')}
      selectedKey={toKey(value)}
      onSelectionChange={(key) => {
        const nextValue = String(key).slice(KEY_PREFIX.length);
        if (key !== null && nextValue !== value) {
          onChange(nextValue);
        }
      }}
      onBlur={onBlur}
    >
      <AriaButton id={id} ref={ref} className={styles.trigger}>
        <SelectValue className={styles.value} />
        <svg className={styles.chevron} viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </AriaButton>
      <Popover className={styles.popover} offset={4}>
        <ListBox className={styles.list}>
          {options.map((option) => (
            <ListBoxItem key={option.value} id={toKey(option.value)} className={styles.option}>
              {option.label}
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </AriaSelect>
  );
}
