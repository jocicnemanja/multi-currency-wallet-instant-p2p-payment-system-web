import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import { Badge } from '../badge/badge';
import { DescriptionList } from './description-list';

describe('DescriptionList', () => {
  it('pairs each term with its value', async () => {
    const { container } = render(
      <DescriptionList
        items={[
          { label: 'Reference', value: 'INV-1' },
          { label: 'Status', value: <Badge tone="success">Posted</Badge> },
        ]}
      />,
    );
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Reference',
      'Status',
    ]);
    expect(screen.getAllByRole('definition')[1]).toHaveTextContent('Posted');
    expect((await axe(container)).violations).toEqual([]);
  });
});
