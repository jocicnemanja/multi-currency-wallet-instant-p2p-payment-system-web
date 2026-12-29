import type { ReactElement } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Button, Card } from '@repo/ui';

const CHUNK_LOAD_ERROR_PATTERN =
  /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|unable to preload css/i;

export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  return error.name === 'ChunkLoadError' || CHUNK_LOAD_ERROR_PATTERN.test(error.message);
}

export function RouteErrorBoundary(): ReactElement {
  const error = useRouteError();
  const isStaleChunk = isChunkLoadError(error);
  const title = isStaleChunk ? 'Update available' : 'Something went wrong';
  const message = isStaleChunk
    ? 'A newer version of Wallet Admin is available. Reload the page to continue.'
    : isRouteErrorResponse(error)
      ? `${error.status} ${error.statusText}`
      : error instanceof Error
        ? error.message
        : 'An unexpected error occurred.';

  return (
    <Card.Root role="alert">
      <Card.Header>{title}</Card.Header>
      <Card.Body>{message}</Card.Body>
      <Card.Footer>
        <Button variant="primary" onPress={() => window.location.reload()}>
          Reload page
        </Button>
      </Card.Footer>
    </Card.Root>
  );
}
