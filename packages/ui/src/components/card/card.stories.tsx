import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../badge/badge';
import { Button } from '../button/button';
import { Card } from './card';

const meta = {
  title: 'Components/Card',
  component: Card.Root,
  tags: ['autodocs'],
  args: {
    children: 'Card content',
  },
} satisfies Meta<typeof Card.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CurrencyWalletSummary: Story = {
  render: () => (
    <Card.Root style={{ maxWidth: '22rem' }}>
      <Card.Header>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>EUR Treasury Wallet</span>
          <Badge tone="success">ACTIVE</Badge>
        </div>
      </Card.Header>
      <Card.Body>
        <div style={{ fontSize: '1.5rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
          €128,450.25
        </div>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
          Available instant SEPA liquidity
        </p>
      </Card.Body>
      <Card.Footer>
        <Button variant="secondary">Transfer funds</Button>
      </Card.Footer>
    </Card.Root>
  ),
};
