import type { ReactElement } from 'react';
import { TransactionsPage } from '../features/transactions';
import { useAppEnv } from '../providers/app-providers';

export function Component(): ReactElement {
  const { defaultLocale, defaultTimeZone } = useAppEnv();
  return <TransactionsPage locale={defaultLocale} timeZone={defaultTimeZone} />;
}
