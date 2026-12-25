import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

export interface UseThemeResult {
  readonly theme: ThemeMode;
  readonly toggleTheme: () => void;
}

export function useTheme(initialTheme: ThemeMode = 'light'): UseThemeResult {
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'));
  }, []);

  return { theme, toggleTheme };
}
