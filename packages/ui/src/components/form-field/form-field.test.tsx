import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import { FormField } from './form-field';

describe('FormField', () => {
  it('exposes accessible label, aria-invalid state, and alert error message', async () => {
    const { container } = render(
      <FormField.Root isInvalid>
        <FormField.Label htmlFor="amount-input">Amount</FormField.Label>
        <FormField.Input id="amount-input" isInvalid aria-describedby="amount-error" />
        <FormField.Error id="amount-error" message="Enter a valid positive amount" />
      </FormField.Root>,
    );

    const input = screen.getByLabelText('Amount');
    expect(input.getAttribute('aria-invalid')).toBe('true');

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Enter a valid positive amount');

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });

  it('renders nothing for empty error messages', () => {
    render(
      <FormField.Root>
        <FormField.Label htmlFor="note-input">Note</FormField.Label>
        <FormField.Input id="note-input" />
        <FormField.Error />
      </FormField.Root>,
    );

    expect(screen.queryByRole('alert')).toBeNull();
  });
});
