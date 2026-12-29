import type { ReactElement } from 'react';
import { Badge, Button, Card, DescriptionList, PageHeader } from '@repo/ui';
import styles from './overview-view.module.css';

export interface OverviewViewProps {
  readonly locale: string;
  readonly timeZone: string;
  readonly onOpenTransactions: () => void;
}

const RAIL_STATUS_ITEMS = [
  { label: 'Instant P2P ledger', value: <Badge tone="success">Operational</Badge> },
  { label: 'FX settlement engine', value: <Badge tone="success">Operational</Badge> },
  { label: 'Webhook outbox dispatcher', value: <Badge tone="info">Idle</Badge> },
] as const;

export function OverviewView({
  locale,
  timeZone,
  onOpenTransactions,
}: OverviewViewProps): ReactElement {
  return (
    <div className={styles.view}>
      <PageHeader
        title="Overview"
        actions={
          <Button variant="primary" onPress={onOpenTransactions}>
            View transactions
          </Button>
        }
      />

      <div className={styles.grid}>
        <Card.Root>
          <Card.Header>Payment rails health</Card.Header>
          <Card.Body>
            <DescriptionList items={RAIL_STATUS_ITEMS} />
          </Card.Body>
        </Card.Root>

        <Card.Root>
          <Card.Header>Operator session</Card.Header>
          <Card.Body>
            <DescriptionList
              items={[
                { label: 'Display locale', value: locale },
                { label: 'Time zone', value: timeZone },
                { label: 'Supported currencies', value: 'USD, EUR, GBP, JPY' },
              ]}
            />
          </Card.Body>
        </Card.Root>
      </div>
    </div>
  );
}
