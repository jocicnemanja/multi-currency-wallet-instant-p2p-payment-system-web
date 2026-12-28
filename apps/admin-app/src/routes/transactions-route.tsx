import type { ReactElement } from 'react';
import { TransactionsView } from '../features/transactions';
import { useAppEnv } from '../providers/app-providers';

export function Component(): ReactElement {
  const { defaultLocale, defaultTimeZone } = useAppEnv();
  return <TransactionsView locale={defaultLocale} timeZone={defaultTimeZone} />;
}
