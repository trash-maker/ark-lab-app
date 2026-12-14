import { useCallback, useEffect, useState } from 'react';
import {
  THEME_STORAGE_KEY,
  applyThemePreference,
  readThemePreference,
  saveThemePreference,
  type ThemePreference,
} from './theme';

/** Tema dell'app: preferenza salvata nel browser e sincronizzata tra le schede aperte. */
export function useTheme() {
  const [theme, setThemeState] = useState<ThemePreference>(readThemePreference);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    saveThemePreference(next);
    applyThemePreference(next);
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
      const next = readThemePreference();
      setThemeState(next);
      applyThemePreference(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { theme, setTheme };
}
