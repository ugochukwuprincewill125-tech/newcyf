import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { DEFAULT_FAMILY_THEME, resolveFamilyTheme, themeToCssVars, type FamilyTheme } from '../theme/familyTheme';

interface FamilyThemeContextValue {
  theme: FamilyTheme;
  cssVars: React.CSSProperties;
  hasFamily: boolean;
}

const FamilyThemeContext = createContext<FamilyThemeContextValue>({
  theme: DEFAULT_FAMILY_THEME,
  cssVars: themeToCssVars(DEFAULT_FAMILY_THEME),
  hasFamily: false,
});

export function FamilyThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const theme = useMemo(
    () => resolveFamilyTheme({ family_slug: user?.family_slug, family_color: user?.family_color }),
    [user?.family_slug, user?.family_color]
  );
  const cssVars = useMemo(() => themeToCssVars(theme), [theme]);
  const hasFamily = Boolean(user?.family_slug || user?.family_color);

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
    <FamilyThemeContext.Provider value={{ theme, cssVars, hasFamily }}>
      {children}
    </FamilyThemeContext.Provider>
  );
}

export function useFamilyTheme() {
  return useContext(FamilyThemeContext);
}
