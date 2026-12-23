import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router';

import { createQueryClient } from './api/query-client';
import styles from './app.module.css';
import { TransactionsPage } from './features/transactions/components/transactions-page';

export function App() {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <nav className={styles.nav} aria-label="Primary navigation">
          <div className={styles.navInner}>
            <span className={styles.brand}>Enterprise Finance Admin</span>
            <div className={styles.links}>
              <NavLink
                to="/transactions"
                className={({ isActive }) =>
                  isActive ? `${styles.link} ${styles.linkActive}` : styles.link
                }
              >
                Transactions
              </NavLink>
            </div>
          </div>
        </nav>

        <Routes>
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="*" element={<Navigate to="/transactions" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
