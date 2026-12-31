export const loadOverviewRoute = () => import('./overview-route');
export const loadTransactionsRoute = () => import('./transactions-route');
export const loadWalletsRoute = () => import('./wallets-route');

export function prefetchOverviewRoute(): void {
  void loadOverviewRoute().catch(() => undefined);
}

export function prefetchTransactionsRoute(): void {
  void loadTransactionsRoute().catch(() => undefined);
}

export function prefetchWalletsRoute(): void {
  void loadWalletsRoute().catch(() => undefined);
}
