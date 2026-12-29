import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button/button';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('renders title, description, icon, and interactive action with zero axe violations', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();

    const { container } = render(
      <EmptyState
        icon={<span>∅</span>}
        title="No matching transactions"
        description="Try adjusting or resetting your filters."
        action={
          <Button variant="secondary" onPress={onReset}>
            Reset filters
          </Button>
        }
      />,
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No matching transactions' })).toBeInTheDocument();
    expect(screen.getByText('Try adjusting or resetting your filters.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(onReset).toHaveBeenCalledTimes(1);

    expect((await axe(container)).violations).toEqual([]);
  });
});
