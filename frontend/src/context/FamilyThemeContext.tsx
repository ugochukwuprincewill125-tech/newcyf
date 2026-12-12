import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { DEFAULT_FAMILY_THEME, resolveFamilyTheme, themeToCssVars, type FamilyTheme } from '../theme/familyTheme';

interface FamilyThemeContextValue {
  theme: FamilyTheme;
  cssVars: React.CSSProperties;
  hasFamily: boolean;
  familyLabel: string | null;
}

const FamilyThemeContext = createContext<FamilyThemeContextValue>({
  theme: DEFAULT_FAMILY_THEME,
  cssVars: themeToCssVars(DEFAULT_FAMILY_THEME),
  hasFamily: false,
  familyLabel: null,
});

export function FamilyThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const theme = useMemo(
    () =>
      resolveFamilyTheme({
        family_slug: user?.family_slug,
        family_name: user?.family_name,
        family_color: user?.family_color,
      }),
    [user?.family_slug, user?.family_name, user?.family_color]
  );
  const cssVars = useMemo(() => themeToCssVars(theme), [theme]);
  const hasFamily = Boolean(user?.family_slug || user?.family_name || user?.family_color);
  const familyLabel = hasFamily
    ? theme.key !== 'default'
      ? theme.label
      : user?.family_name || null
    : null;

  // Keep CSS vars on :root in sync so portals/modals can also read them.
  useEffect(() => {
    const root = document.documentElement;
    const entries = Object.entries(cssVars as Record<string, string>);
    entries.forEach(([k, v]) => root.style.setProperty(k, v));
    root.dataset.familyTheme = theme.key;
    return () => {
      entries.forEach(([k]) => root.style.removeProperty(k));
      delete root.dataset.familyTheme;
    };
  }, [cssVars, theme.key]);

  return (
    <FamilyThemeContext.Provider value={{ theme, cssVars, hasFamily, familyLabel }}>
      {children}
    </FamilyThemeContext.Provider>
  );
}

export function useFamilyTheme() {
  return useContext(FamilyThemeContext);
}
