import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import type { SelectOption } from '../../types/primitives';
import styles from './form-field.module.css';

export interface FormFieldRootProps {
  readonly isInvalid?: boolean;
  readonly children: ReactNode;
}

export interface FormFieldLabelProps extends ComponentPropsWithRef<'label'> {
  readonly children: ReactNode;
}

export interface FormFieldInputProps extends ComponentPropsWithRef<'input'> {
  readonly isInvalid?: boolean;
}

export type FormFieldSelectOption = SelectOption;

export interface FormFieldSelectProps extends ComponentPropsWithRef<'select'> {
  readonly options: readonly FormFieldSelectOption[];
  readonly isInvalid?: boolean;
}

export interface FormFieldHintProps {
  readonly id?: string;
  readonly children: ReactNode;
}

export interface FormFieldErrorProps {
  readonly id?: string;
  readonly message?: string;
}

function FormFieldRoot({ isInvalid, children }: FormFieldRootProps): ReactElement {
  return (
    <div className={styles.root} data-invalid={isInvalid || undefined}>
      {children}
    </div>
  );
}

function FormFieldLabel({ children, className, htmlFor, ...props }: FormFieldLabelProps): ReactElement {
  return (
    <label {...props} htmlFor={htmlFor} className={[styles.label, className].filter(Boolean).join(' ')}>
      {children}
    </label>
  );
}

function FormFieldInput({ isInvalid, className, ...props }: FormFieldInputProps): ReactElement {
  return (
    <input
      {...props}
      aria-invalid={isInvalid || undefined}
      className={[styles.control, className].filter(Boolean).join(' ')}
    />
  );
}

function FormFieldSelect({
  options,
  isInvalid,
  className,
  ...props
}: FormFieldSelectProps): ReactElement {
  return (
    <select
      {...props}
      aria-invalid={isInvalid || undefined}
      className={[styles.control, className].filter(Boolean).join(' ')}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function FormFieldHint({ id, children }: FormFieldHintProps): ReactElement {
  return (
    <p id={id} className={styles.hint}>
      {children}
    </p>
  );
}

function FormFieldError({ id, message }: FormFieldErrorProps): ReactElement | null {
  if (!message) {
    return null;
  }
  return (
    <p id={id} role="alert" className={styles.error}>
      {message}
    </p>
  );
}

export const FormField = {
  Root: FormFieldRoot,
  Label: FormFieldLabel,
  Input: FormFieldInput,
  Select: FormFieldSelect,
  Hint: FormFieldHint,
  Error: FormFieldError,
};
