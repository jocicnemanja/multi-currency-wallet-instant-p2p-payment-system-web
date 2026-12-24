import type { ReactElement } from 'react';
import { Button, Dialog, FormField } from '@repo/ui';
import { useTransactionForm } from '../hooks/use-transaction-form';
import type { TransactionFormValues } from '../schemas/transaction-form.schema';

const DIRECTION_OPTIONS = [
  { value: 'DEBIT', label: 'Debit (Outflow)' },
  { value: 'CREDIT', label: 'Credit (Inflow)' },
] as const;

const CURRENCY_OPTIONS = [
  { value: 'USD', label: 'USD' },
  { value: 'EUR', label: 'EUR' },
  { value: 'GBP', label: 'GBP' },
  { value: 'BRL', label: 'BRL' },
  { value: 'JPY', label: 'JPY' },
  { value: 'KWD', label: 'KWD' },
] as const;

export interface AddEditTransactionModalProps {
  readonly isOpen: boolean;
  readonly title: string;
  readonly defaultValues?: Partial<TransactionFormValues>;
  readonly isSubmitting: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (values: TransactionFormValues) => Promise<void>;
}

export function AddEditTransactionModal({
  isOpen,
  title,
  defaultValues,
  isSubmitting,
  onClose,
  onSubmit,
}: AddEditTransactionModalProps): ReactElement {
  const { form, handleSubmit, canDiscard } = useTransactionForm({
    defaultValues,
    onSubmit,
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && canDiscard()) {
      onClose();
    }
  };

  const { errors } = form.formState;

  return (
    <Dialog.Root isOpen={isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Content aria-label={title}>
        <form onSubmit={handleSubmit} noValidate>
          <Dialog.Header>{title}</Dialog.Header>
          <Dialog.Body>
            <FormField.Root isInvalid={Boolean(errors.description)}>
              <FormField.Label htmlFor="tx-description">Description</FormField.Label>
              <FormField.Input
                id="tx-description"
                isInvalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'tx-description-error' : undefined}
                {...form.register('description')}
              />
              <FormField.Error id="tx-description-error" message={errors.description?.message} />
            </FormField.Root>

            <FormField.Root isInvalid={Boolean(errors.counterpartyName)}>
              <FormField.Label htmlFor="tx-counterparty">Counterparty</FormField.Label>
              <FormField.Input
                id="tx-counterparty"
                isInvalid={Boolean(errors.counterpartyName)}
                aria-describedby={errors.counterpartyName ? 'tx-counterparty-error' : undefined}
                {...form.register('counterpartyName')}
              />
              <FormField.Error
                id="tx-counterparty-error"
                message={errors.counterpartyName?.message}
              />
            </FormField.Root>

            <FormField.Root isInvalid={Boolean(errors.amount)}>
              <FormField.Label htmlFor="tx-amount">Amount</FormField.Label>
              <FormField.Input
                id="tx-amount"
                inputMode="decimal"
                placeholder="0.00"
                isInvalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
                {...form.register('amount')}
              />
              <FormField.Error id="tx-amount-error" message={errors.amount?.message} />
            </FormField.Root>

            <FormField.Root>
              <FormField.Label htmlFor="tx-currency">Currency</FormField.Label>
              <FormField.Select
                id="tx-currency"
                options={CURRENCY_OPTIONS}
                {...form.register('currency')}
              />
            </FormField.Root>

            <FormField.Root>
              <FormField.Label htmlFor="tx-direction">Direction</FormField.Label>
              <FormField.Select
                id="tx-direction"
                options={DIRECTION_OPTIONS}
                {...form.register('direction')}
              />
            </FormField.Root>

            <FormField.Root isInvalid={Boolean(errors.category)}>
              <FormField.Label htmlFor="tx-category">Category</FormField.Label>
              <FormField.Input
                id="tx-category"
                isInvalid={Boolean(errors.category)}
                aria-describedby={errors.category ? 'tx-category-error' : undefined}
                {...form.register('category')}
              />
              <FormField.Error id="tx-category-error" message={errors.category?.message} />
            </FormField.Root>

            <FormField.Root isInvalid={Boolean(errors.occurredAt)}>
              <FormField.Label htmlFor="tx-date">Occurred date</FormField.Label>
              <FormField.Input
                id="tx-date"
                type="date"
                isInvalid={Boolean(errors.occurredAt)}
                aria-describedby={errors.occurredAt ? 'tx-date-error' : undefined}
                {...form.register('occurredAt')}
              />
              <FormField.Error id="tx-date-error" message={errors.occurredAt?.message} />
            </FormField.Root>

            <FormField.Error message={errors.root?.serverError?.message} />
          </Dialog.Body>
          <Dialog.Footer>
            <Button variant="secondary" onPress={() => handleOpenChange(false)}>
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
