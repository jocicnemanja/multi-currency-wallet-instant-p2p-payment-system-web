import type { Preview } from '@storybook/react-vite';
import '@repo/ui/styles/fonts.css';
import '@repo/ui/styles/tokens.css';
import '@repo/ui/styles/reset.css';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Global theme for UI components',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'light',
  },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', theme);
      document.body.style.backgroundColor = 'var(--color-bg-canvas)';
      document.body.style.color = 'var(--color-text-primary)';
      return Story();
    },
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: 'todo',
    },
  },
};

export default preview;
