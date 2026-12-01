import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const MintThemeContext = createContext({
  theme: 'dark',
  setTheme: () => {},
  toggleTheme: () => {},
});

const STORAGE_KEY = 'mint-theme';

function readInitialTheme(defaultTheme) {
  if (typeof window === 'undefined') {
    return defaultTheme === 'light' ? 'light' : 'dark';
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    const legacy = window.localStorage.getItem('theme');
    if (legacy === 'light' || legacy === 'dark') return legacy;
  } catch {
    /* localStorage can be blocked */
  }
  return defaultTheme === 'light' ? 'light' : 'dark';
}

/**
 * Single source of truth for the Mint theme.
 * Writes data-mint-theme plus .dark/.light and data-theme so existing
 * per-app theme CSS keeps working during the migration.
 */
export function MintThemeProvider({ children, defaultTheme }) {
  const [theme, setThemeState] = useState(() => readInitialTheme(defaultTheme));

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-mint-theme', theme);
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
    root.style.colorScheme = theme;
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
      // Mirror the legacy keys used by older Mint apps.
      window.localStorage.setItem('theme', theme);
      window.localStorage.setItem('darkMode', JSON.stringify(theme === 'dark'));
    } catch {
      /* ignore */
    }
  }, [theme]);

  const setTheme = useCallback((next) => {
    setThemeState(next === 'light' ? 'light' : 'dark');
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => (current === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <MintThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </MintThemeContext.Provider>
  );
}

export function useMintTheme() {
  return useContext(MintThemeContext);
}

export default MintThemeProvider;
