import type { FormEventHandler, ReactElement } from 'react';
import {
  Controller,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form';
import { Button, Dialog, FormField } from '@repo/ui';
import type { WalletEditorOptions } from './wallet-editor-mapper';
import type { WalletEditorValues } from './wallet-editor-schema';

function joinDescribedBy(
  hintId: string | null,
  errorId: string,
  hasError: boolean,
): string | undefined {
  const ids = [hintId, hasError ? errorId : null].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

export interface WalletEditorModalProps {
  readonly isOpen: boolean;
  readonly title: string;
  readonly isEditMode: boolean;
  readonly submitLabel: string;
  readonly options: WalletEditorOptions;
  readonly control: Control<WalletEditorValues>;
  readonly register: UseFormRegister<WalletEditorValues>;
  readonly errors: FieldErrors<WalletEditorValues>;
  readonly isSubmitting: boolean;
  readonly onSubmit: FormEventHandler<HTMLFormElement>;
  readonly onClose: () => void;
}

export function WalletEditorModal({
  isOpen,
  title,
  isEditMode,
  submitLabel,
  options,
  control,
  register,
  errors,
  isSubmitting,
  onSubmit,
  onClose,
}: WalletEditorModalProps): ReactElement {
  const labelError = errors.label?.message;
  const ownerIdError = errors.ownerId?.message;
  const ownerNameError = errors.ownerName?.message;
  const accountTypeError = errors.accountType?.message;
  const currencyError = errors.currency?.message;
  const dailyLimitError = errors.dailyLimit?.message;

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) {
          onClose();
        }
      }}
    >
      <Dialog.Content aria-label={title}>
        <form onSubmit={onSubmit} noValidate>
          <Dialog.Header>{title}</Dialog.Header>
          <Dialog.Body>
            <FormField.Root isInvalid={Boolean(labelError)}>
              <FormField.Label htmlFor="wallet-label">Label</FormField.Label>
              <FormField.Input
                id="wallet-label"
                isInvalid={Boolean(labelError)}
                aria-describedby={joinDescribedBy(null, 'wallet-label-error', Boolean(labelError))}
                {...register('label')}
              />
              <FormField.Error id="wallet-label-error" message={labelError} />
            </FormField.Root>

            <FormField.Root isInvalid={Boolean(ownerIdError)}>
              <FormField.Label htmlFor="wallet-ownerId">Owner ID</FormField.Label>
              <FormField.Input
                id="wallet-ownerId"
                readOnly={isEditMode}
                aria-readonly={isEditMode || undefined}
                isInvalid={Boolean(ownerIdError)}
                aria-describedby={joinDescribedBy(
                  isEditMode ? 'wallet-ownerId-hint' : null,
                  'wallet-ownerId-error',
                  Boolean(ownerIdError),
                )}
                {...register('ownerId')}
              />
              {isEditMode ? (
                <FormField.Hint id="wallet-ownerId-hint">
                  Owner ID cannot be changed after creation.
                </FormField.Hint>
              ) : null}
              <FormField.Error id="wallet-ownerId-error" message={ownerIdError} />
            </FormField.Root>

            <FormField.Root isInvalid={Boolean(ownerNameError)}>
              <FormField.Label htmlFor="wallet-ownerName">Owner name</FormField.Label>
              <FormField.Input
                id="wallet-ownerName"
                isInvalid={Boolean(ownerNameError)}
                aria-describedby={joinDescribedBy(
                  null,
                  'wallet-ownerName-error',
                  Boolean(ownerNameError),
                )}
                {...register('ownerName')}
              />
              <FormField.Error id="wallet-ownerName-error" message={ownerNameError} />
            </FormField.Root>

            <FormField.Root isInvalid={Boolean(accountTypeError)}>
              <FormField.Label htmlFor="wallet-accountType">Account type</FormField.Label>
              <Controller
                control={control}
                name="accountType"
                render={({ field }) => (
                  <FormField.Select
                    ref={field.ref}
                    id="wallet-accountType"
                    options={options.accountType}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isInvalid={Boolean(accountTypeError)}
                    aria-describedby={joinDescribedBy(
                      null,
                      'wallet-accountType-error',
                      Boolean(accountTypeError),
                    )}
                  />
                )}
              />
              <FormField.Error id="wallet-accountType-error" message={accountTypeError} />
            </FormField.Root>

            <FormField.Root isInvalid={Boolean(currencyError)}>
              <FormField.Label htmlFor="wallet-currency">Currency</FormField.Label>
              <Controller
                control={control}
                name="currency"
                render={({ field }) => (
                  <FormField.Select
                    ref={field.ref}
                    id="wallet-currency"
                    options={options.currency}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    isDisabled={isEditMode}
                    isInvalid={Boolean(currencyError)}
                    aria-describedby={joinDescribedBy(
                      isEditMode ? 'wallet-currency-hint' : null,
                      'wallet-currency-error',
                      Boolean(currencyError),
                    )}
                  />
                )}
              />
              {isEditMode ? (
                <FormField.Hint id="wallet-currency-hint">
                  Currency cannot be changed after creation.
                </FormField.Hint>
              ) : null}
              <FormField.Error id="wallet-currency-error" message={currencyError} />
            </FormField.Root>

            <FormField.Root isInvalid={Boolean(dailyLimitError)}>
              <FormField.Label htmlFor="wallet-dailyLimit">Daily transfer limit</FormField.Label>
              <FormField.Input
                id="wallet-dailyLimit"
                inputMode="decimal"
                placeholder="0.00"
                isInvalid={Boolean(dailyLimitError)}
                aria-describedby={joinDescribedBy(
                  'wallet-dailyLimit-hint',
                  'wallet-dailyLimit-error',
                  Boolean(dailyLimitError),
                )}
                {...register('dailyLimit')}
              />
              <FormField.Hint id="wallet-dailyLimit-hint">
                Maximum daily outbound transfer in wallet currency.
              </FormField.Hint>
              <FormField.Error id="wallet-dailyLimit-error" message={dailyLimitError} />
            </FormField.Root>

            <FormField.Error message={errors.root?.serverError?.message} />
          </Dialog.Body>
          <Dialog.Footer>
            <Button variant="secondary" isDisabled={isSubmitting} onPress={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isDisabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : submitLabel}
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
