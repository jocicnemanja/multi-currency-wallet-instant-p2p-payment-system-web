import type { ReactElement } from 'react';
import { Card, PageHeader } from '@repo/ui';

export function Component(): ReactElement {
  return (
    <>
      <PageHeader title="Dashboard" />
      <Card.Root>
        <Card.Header>Welcome</Card.Header>
        <Card.Body>Your wallet workspace is ready.</Card.Body>
      </Card.Root>
    </>
  );
}
