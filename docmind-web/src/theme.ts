import { useEffect, useState, useSyncExternalStore } from 'react';

export type Theme = 'system' | 'light' | 'dark';
const KEY = 'docmind-theme';

function saved(): Theme {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

/** "system" leaves the colour scheme to the browser, including later changes to it. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(saved);
  const prefersDark = useSyncExternalStore(
    (changed) => {
      systemDark.addEventListener('change', changed);
      return () => systemDark.removeEventListener('change', changed);
    },
    () => systemDark.matches,
  );

  useEffect(() => {
    if (theme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    try {
      if (theme === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, theme);
    } catch {
      // storage can be blocked; the choice then lasts until reload
    }
  }, [theme]);

  const dark = theme === 'system' ? prefersDark : theme === 'dark';
  // choosing what the browser already uses goes back to following the browser
  const toggle = () => setTheme(!dark === prefersDark ? 'system' : dark ? 'light' : 'dark');

  return { dark, toggle };
}
