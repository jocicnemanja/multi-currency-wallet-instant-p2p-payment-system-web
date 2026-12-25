import type { ReactElement } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Button, Card } from '@repo/ui';

export function RouteErrorBoundary(): ReactElement {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'An unexpected error occurred.';

  return (
    <Card.Root role="alert">
      <Card.Header>Something went wrong</Card.Header>
      <Card.Body>{message}</Card.Body>
      <Card.Footer>
        <Button variant="primary" onPress={() => window.location.reload()}>
          Reload page
        </Button>
      </Card.Footer>
    </Card.Root>
  );
}
