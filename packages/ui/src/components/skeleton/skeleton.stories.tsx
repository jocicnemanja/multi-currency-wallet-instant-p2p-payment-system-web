import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton } from './skeleton';

const meta = {
  title: 'Components/Skeleton',
  component: Skeleton,
  tags: ['autodocs'],
  args: {
    variant: 'text',
    width: '100%',
  },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TextLine: Story = {
  args: {
    variant: 'text',
    width: '16rem',
  },
};

export const KpiCardLoading: Story = {
  render: () => (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        padding: '1rem',
        maxWidth: '20rem',
        border: '1px solid var(--color-border-default)',
        borderRadius: 'var(--primitive-radius-lg)',
        backgroundColor: 'var(--color-bg-surface)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Skeleton variant="circle" width={36} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
          <Skeleton variant="text" width="50%" />
          <Skeleton variant="text" width="80%" />
        </div>
      </div>
      <Skeleton variant="rect" height={44} />
    </div>
  ),
};
