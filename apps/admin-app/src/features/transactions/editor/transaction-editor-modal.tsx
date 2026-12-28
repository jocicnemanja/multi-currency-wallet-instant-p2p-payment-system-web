import type { FormEventHandler, ReactElement } from 'react';
import {
  Controller,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form';
import { Button, Dialog, FormField } from '@repo/ui';
import type { TransactionEditorOptions } from './transaction-editor-mapper';
import type { TransactionEditorValues } from './transaction-editor-schema';

const TEXT_FIELDS = [
  { name: 'description', label: 'Description' },
  { name: 'counterpartyName', label: 'Counterparty' },
  { name: 'amount', label: 'Amount', inputMode: 'decimal', placeholder: '0.00' },
] as const;

const SELECT_FIELDS = [
  { name: 'currency', label: 'Currency' },
  { name: 'direction', label: 'Direction' },
  { name: 'category', label: 'Category' },
] as const;

const DATE_FIELD = { name: 'occurredAt', label: 'Occurred date', type: 'date' } as const;

export interface TransactionEditorModalProps {
  readonly isOpen: boolean;
  readonly title: string;
  readonly options: TransactionEditorOptions;
  readonly control: Control<TransactionEditorValues>;
  readonly register: UseFormRegister<TransactionEditorValues>;
  readonly errors: FieldErrors<TransactionEditorValues>;
  readonly isSubmitting: boolean;
  readonly onSubmit: FormEventHandler<HTMLFormElement>;
  readonly onClose: () => void;
}

export function TransactionEditorModal({
  isOpen,
  title,
  options,
  control,
  register,
  errors,
  isSubmitting,
  onSubmit,
  onClose,
}: TransactionEditorModalProps): ReactElement {
  const renderInput = ({
    name,
    label,
    ...inputProps
  }: (typeof TEXT_FIELDS)[number] | typeof DATE_FIELD) => {
    const message = errors[name]?.message;
    const errorId = `transaction-${name}-error`;
    return (
      <FormField.Root key={name} isInvalid={Boolean(message)}>
        <FormField.Label htmlFor={`transaction-${name}`}>{label}</FormField.Label>
        <FormField.Input
          id={`transaction-${name}`}
          isInvalid={Boolean(message)}
          aria-describedby={message ? errorId : undefined}
          {...inputProps}
          {...register(name)}
        />
        <FormField.Error id={errorId} message={message} />
      </FormField.Root>
    );
  };

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <Dialog.Content aria-label={title}>
        <form onSubmit={onSubmit} noValidate>
          <Dialog.Header>{title}</Dialog.Header>
          <Dialog.Body>
            {TEXT_FIELDS.map(renderInput)}

            {SELECT_FIELDS.map(({ name, label }) => {
              const message = errors[name]?.message;
              const errorId = `transaction-${name}-error`;
              return (
                <FormField.Root key={name} isInvalid={Boolean(message)}>
                  <FormField.Label htmlFor={`transaction-${name}`}>{label}</FormField.Label>
                  <Controller
                    control={control}
                    name={name}
                    render={({ field }) => (
                      <FormField.Select
                        ref={field.ref}
                        id={`transaction-${name}`}
                        options={options[name]}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        isInvalid={Boolean(message)}
                        aria-describedby={message ? errorId : undefined}
                      />
                    )}
                  />
                  <FormField.Error id={errorId} message={message} />
                </FormField.Root>
              );
            })}

            {renderInput(DATE_FIELD)}

            <FormField.Error message={errors.root?.serverError?.message} />
          </Dialog.Body>
          <Dialog.Footer>
            <Button variant="secondary" onPress={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isDisabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Save transaction'}
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
