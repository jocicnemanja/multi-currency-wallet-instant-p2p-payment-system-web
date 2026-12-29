import type { ReactElement } from 'react';
import { useNavigate } from 'react-router';
import { OverviewView } from '../features/overview';
import { useAppEnv } from '../providers/app-providers';

export function Component(): ReactElement {
  const { defaultLocale, defaultTimeZone } = useAppEnv();
  const navigate = useNavigate();

  return (
    <OverviewView
      locale={defaultLocale}
      timeZone={defaultTimeZone}
      onOpenTransactions={() => void navigate('/transactions')}
    />
  );
}
