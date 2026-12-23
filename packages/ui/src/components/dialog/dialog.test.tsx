import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Button } from '../button/button';
import { Dialog } from './dialog';

beforeAll(() => {
  // jsdom 26 does not implement CSS.escape, which react-aria calls for meta tag lookups.
  if (typeof globalThis.CSS === 'undefined') {
    Object.defineProperty(globalThis, 'CSS', {
      value: { escape: (value: string) => value.replace(/([^\w-])/g, '\\$1') },
      configurable: true,
    });
  }
});

describe('Dialog', () => {
  it('renders an accessible modal dialog and calls onOpenChange when closed', async () => {
    const user = userEvent.setup();
    const handleOpenChange = vi.fn();

    const { container } = render(
      <Dialog.Root isOpen onOpenChange={handleOpenChange}>
        <Dialog.Content aria-label="Edit item">
          <Dialog.Header>Edit item</Dialog.Header>
          <Dialog.Body>Dialog content</Dialog.Body>
          <Dialog.Footer>
            <Button variant="secondary" onPress={() => handleOpenChange(false)}>
              Cancel
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>,
    );

    expect(screen.getByRole('dialog', { name: 'Edit item' })).toBeTruthy();
    expect(screen.getByText('Dialog content')).toBeTruthy();

    const results = await axe(container);
    expect(results.violations).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });
});
