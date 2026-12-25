import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { Card, PageHeader } from '@repo/ui';

export function Component(): ReactElement {
  return (
    <>
      <PageHeader title="Dashboard" />
      <Card.Root>
        <Card.Header>Transactions</Card.Header>
        <Card.Body>
          <Link to="/transactions">View all transactions</Link>
        </Card.Body>
      </Card.Root>
    </>
  );
}
