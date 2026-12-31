import type { ReactElement } from 'react';
import { WalletsView } from '../features/wallets';
import { useAppEnv } from '../providers/app-providers';

export function Component(): ReactElement {
  const { defaultLocale, defaultTimeZone } = useAppEnv();
  return <WalletsView locale={defaultLocale} timeZone={defaultTimeZone} />;
}
