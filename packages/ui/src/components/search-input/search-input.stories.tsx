import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactElement } from 'react';
import { SearchInput } from './search-input';

function DebouncedSearchDemo(): ReactElement {
  const [committed, setCommitted] = useState('');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '22rem' }}>
      <SearchInput
        value={committed}
        placeholder="Reference, counterparty, description..."
        debounceMs={250}
        onSearchChange={setCommitted}
      />
      <output style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
        Committed query (250ms debounce): <strong>{committed || '—'}</strong>
      </output>
    </div>
  );
}

const meta = {
  title: 'Components/SearchInput',
  component: SearchInput,
  tags: ['autodocs'],
  args: {
    value: '',
    placeholder: 'Search transactions...',
    onSearchChange: () => {},
  },
} satisfies Meta<typeof SearchInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InteractiveDebounce: Story = {
  render: () => <DebouncedSearchDemo />,
};
