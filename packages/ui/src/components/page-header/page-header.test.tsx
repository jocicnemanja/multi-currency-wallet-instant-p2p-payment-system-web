import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import { PageHeader } from './page-header';

describe('PageHeader', () => {
  it('renders an accessible heading with description and actions', async () => {
    const { container } = render(
      <PageHeader title="Payments" description="All payments" actions={<button>Add</button>} />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Payments' })).toBeInTheDocument();
    expect(screen.getByText('All payments')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });
});
