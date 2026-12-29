import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactElement } from 'react';
import { Card } from '../components/card/card';

const SEMANTIC_TOKENS = [
  { name: '--color-bg-canvas', label: 'Canvas Background' },
  { name: '--color-bg-surface', label: 'Surface Background' },
  { name: '--color-bg-subtle', label: 'Subtle Background' },
  { name: '--color-border-default', label: 'Default Border' },
  { name: '--color-text-primary', label: 'Primary Text' },
  { name: '--color-text-secondary', label: 'Secondary Text' },
  { name: '--color-accent-primary', label: 'Brand Accent' },
  { name: '--color-status-success', label: 'Status Success' },
  { name: '--color-status-warning', label: 'Status Warning' },
  { name: '--color-status-danger', label: 'Status Danger' },
] as const;

const SAMPLE_AMOUNTS = [
  '+$111,111.11',
  '−$888,888.88',
  '+$12,340.05',
  '−$9,004.90',
] as const;

function TokensShowcase(): ReactElement {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '56rem' }}>
      <Card.Root>
        <Card.Header>Semantic Theme Tokens (Switch Light / Dark in Toolbar)</Card.Header>
        <Card.Body>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(13rem, 1fr))',
              gap: '0.75rem',
            }}
          >
            {SEMANTIC_TOKENS.map((token) => (
              <div
                key={token.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.5rem',
                  border: '1px solid var(--color-border-default)',
                  borderRadius: 'var(--primitive-radius-md)',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: '2rem',
                    height: '2rem',
                    borderRadius: 'var(--primitive-radius-sm)',
                    backgroundColor: `var(${token.name})`,
                    border: '1px solid var(--color-border-default)',
                    flexShrink: 0,
                  }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <strong style={{ fontSize: '0.8125rem' }}>{token.label}</strong>
                  <code style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                    {token.name}
                  </code>
                </div>
              </div>
            ))}
          </div>
        </Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Header>Fintech Numeric Typography: Proportional vs. Tabular Figures</Card.Header>
        <Card.Body>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div>
              <p
                style={{
                  margin: '0 0 0.5rem',
                  fontSize: '0.8125rem',
                  color: 'var(--color-text-secondary)',
                }}
              >
                Proportional (default — decimal points drift)
              </p>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  padding: '0.75rem',
                  border: '1px solid var(--color-border-default)',
                  borderRadius: 'var(--primitive-radius-md)',
                  fontVariantNumeric: 'proportional-nums',
                  fontWeight: 600,
                }}
              >
                {SAMPLE_AMOUNTS.map((amount) => (
                  <span key={`prop-${amount}`}>{amount}</span>
                ))}
              </div>
            </div>

            <div>
              <p
                style={{
                  margin: '0 0 0.5rem',
                  fontSize: '0.8125rem',
                  color: 'var(--color-text-secondary)',
                }}
              >
                Tabular (<code>tabular-nums</code> — strict column alignment)
              </p>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  padding: '0.75rem',
                  border: '1px solid var(--color-border-default)',
                  borderRadius: 'var(--primitive-radius-md)',
                  fontVariantNumeric: 'tabular-nums',
                  fontWeight: 600,
                }}
              >
                {SAMPLE_AMOUNTS.map((amount) => (
                  <span key={`tab-${amount}`}>{amount}</span>
                ))}
              </div>
            </div>
          </div>
        </Card.Body>
      </Card.Root>
    </div>
  );
}

const meta = {
  title: 'Foundations/Design Tokens',
  component: TokensShowcase,
  tags: ['autodocs'],
} satisfies Meta<typeof TokensShowcase>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {};
