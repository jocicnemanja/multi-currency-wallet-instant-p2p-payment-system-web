import '@testing-library/jest-dom/vitest';

import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './skeleton';

describe('Skeleton', () => {
  it('renders decorative placeholders hidden from assistive technology with zero axe violations', async () => {
    const { container } = render(
      <div>
        <Skeleton variant="text" width="60%" />
        <Skeleton variant="rect" height={48} />
        <Skeleton variant="circle" width={36} />
      </div>,
    );

    const items = container.querySelectorAll('[data-variant]');
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item).toHaveAttribute('aria-hidden', 'true');
    }

    const circle = container.querySelector('[data-variant="circle"]');
    expect(circle).toHaveStyle({ width: '36px', height: '36px' });

    expect((await axe(container)).violations).toEqual([]);
  });
});
