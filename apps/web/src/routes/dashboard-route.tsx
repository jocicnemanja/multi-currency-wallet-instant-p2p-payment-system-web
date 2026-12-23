import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { Card } from '@repo/ui';

export function Component(): ReactElement {
  return (
    <Card.Root>
      <Card.Header>multi-currency-wallet-instant-p2p-payment-system-web</Card.Header>
      <Card.Body>
        <p>
          Monorepo boilerplate structured around CCDAO principles, React Aria primitives, strict
          module boundaries, and layered feature slices.
        </p>
        <Link to="/transactions">Open Finance Transactions →</Link>
      </Card.Body>
    </Card.Root>
  );
}
