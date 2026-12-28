import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import type { SelectOption } from '../../types/primitives';
import { Select, type SelectProps } from '../select/select';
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

export type FormFieldSelectProps = SelectProps;

export interface FormFieldHintProps {
  readonly id?: string;
  readonly children: ReactNode;
}

export interface FormFieldErrorProps {
  readonly id?: string;
  readonly message?: string;
}

// React Aria names the select trigger via aria-labelledby, so labels need a predictable id.
const toLabelId = (controlId: string) => `${controlId}-label`;

function FormFieldRoot({ isInvalid, children }: FormFieldRootProps): ReactElement {
  return (
    <div className={styles.root} data-invalid={isInvalid || undefined}>
      {children}
    </div>
  );
}

function FormFieldLabel({ children, className, htmlFor, ...props }: FormFieldLabelProps): ReactElement {
  return (
    <label
      id={htmlFor ? toLabelId(htmlFor) : undefined}
      {...props}
      htmlFor={htmlFor}
      className={[styles.label, className].filter(Boolean).join(' ')}
    >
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

function FormFieldSelect({ id, ...props }: FormFieldSelectProps): ReactElement {
  return <Select aria-labelledby={id ? toLabelId(id) : undefined} {...props} id={id} />;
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
