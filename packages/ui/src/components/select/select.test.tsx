import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { axe } from 'vitest-axe';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { FormField } from '../form-field/form-field';

beforeAll(() => {
  if (typeof globalThis.CSS?.escape !== 'function') {
    Object.defineProperty(globalThis, 'CSS', {
      value: { escape: (value: string) => value.replace(/([^\w-])/g, '\\$1') },
      configurable: true,
    });
  }
});

const OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'POSTED', label: 'Posted' },
];

function StatusField({ onChange }: { readonly onChange: (value: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <FormField.Root>
      <FormField.Label htmlFor="status">Status</FormField.Label>
      <FormField.Select
        id="status"
        options={OPTIONS}
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
    </FormField.Root>
  );
}

describe('Select', () => {
  it('is labelled, selects by mouse, and can return to an empty value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<StatusField onChange={onChange} />);

    const trigger = screen.getByRole('button', { name: /Status/ });
    expect(trigger).toHaveTextContent('All statuses');
    expect((await axe(container)).violations).toEqual([]);

    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: 'Posted' }));
    expect(onChange).toHaveBeenLastCalledWith('POSTED');
    expect(trigger).toHaveTextContent('Posted');

    await user.click(trigger);
    await user.click(screen.getByRole('option', { name: 'All statuses' }));
    expect(onChange).toHaveBeenLastCalledWith('');
    expect(trigger).toHaveTextContent('All statuses');
  });

  it('supports the keyboard and ignores re-selecting the current value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<StatusField onChange={onChange} />);

    await user.tab();
    await user.keyboard('{Enter}{Enter}');
    expect(onChange).not.toHaveBeenCalled();

    await user.keyboard('{Enter}{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('PENDING');
  });
});
