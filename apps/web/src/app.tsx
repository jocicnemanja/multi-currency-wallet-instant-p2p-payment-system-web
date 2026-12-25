import { Component, type ErrorInfo, type ReactElement, type ReactNode } from 'react';
import { RouterProvider } from 'react-router';
import styles from './app.module.css';
import { router } from './routes/router';

interface AppErrorBoundaryState {
  readonly hasError: boolean;
}

class AppErrorBoundary extends Component<{ readonly children: ReactNode }, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled application error', error, info);
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div role="alert" className={styles.errorFallback}>
          <h1>Application Error</h1>
          <p>Please reload the page to continue.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App(): ReactElement {
  return (
    <AppErrorBoundary>
      <RouterProvider router={router} />
    </AppErrorBoundary>
  );
}
