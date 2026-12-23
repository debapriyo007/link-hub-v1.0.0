import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppThemeId,
  DEFAULT_APP_THEME,
  getStoredAppTheme,
  getStoredWinterSnow,
  saveAppTheme,
  saveWinterSnow,
} from '../utils/appThemes.ts';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

interface AppThemeContextValue {
  appTheme: AppThemeId;
  setAppTheme: (nextTheme: AppThemeId, origin?: ThemeTransitionOrigin) => void;
  winterSnowEnabled: boolean;
  setWinterSnowEnabled: (enabled: boolean) => void;
  santaFlybyNonce: number;
  replaySantaFlyby: () => void;
}

const DEFAULT_CONTEXT_VALUE: AppThemeContextValue = {
  appTheme: DEFAULT_APP_THEME,
  setAppTheme: () => {},
  winterSnowEnabled: true,
  setWinterSnowEnabled: () => {},
  santaFlybyNonce: 0,
  replaySantaFlyby: () => {},
};

const AppThemeContext = createContext<AppThemeContextValue>(DEFAULT_CONTEXT_VALUE);

function applyThemeToDocument(themeId: AppThemeId): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.add('dark');
  root.classList.remove('light');
  root.setAttribute('data-app-theme', themeId);
  root.style.colorScheme = 'dark';

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', themeId === 'winter' ? '#040a14' : '#08090D');
  }
}

export const AppThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appTheme, setAppThemeState] = useState<AppThemeId>(() => getStoredAppTheme());
  const [winterSnowEnabled, setWinterSnowEnabledState] = useState<boolean>(() =>
    getStoredWinterSnow()
  );
  const [santaFlybyNonce, setSantaFlybyNonce] = useState<number>(0);

  // Sync attribute on mount and whenever theme changes
  useEffect(() => {
    applyThemeToDocument(appTheme);
  }, [appTheme]);

  // Sync across multiple browser tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'linkhub_app_theme') {
        setAppThemeState(getStoredAppTheme());
      } else if (event.key === 'linkhub_winter_snow') {
        setWinterSnowEnabledState(getStoredWinterSnow());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setAppTheme = useCallback(
    (nextTheme: AppThemeId, origin?: ThemeTransitionOrigin) => {
      if (nextTheme === appTheme) return;

      const commit = () => {
        saveAppTheme(nextTheme);
        applyThemeToDocument(nextTheme);
        setAppThemeState(nextTheme);
        if (nextTheme === 'winter') {
          setSantaFlybyNonce((n) => n + 1);
        }
      };

      if (typeof document === 'undefined' || typeof window === 'undefined') {
        commit();
        return;
      }

      const prefersReducedMotion = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      if (
        prefersReducedMotion ||
        typeof document.startViewTransition !== 'function'
      ) {
        commit();
        return;
      }

      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      try {
        const transition = document.startViewTransition(() => {
          commit();
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 580,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {
            // View transition aborted or unavailable; theme is already committed
          });
      } catch {
        commit();
      }
    },
    [appTheme]
  );

  const setWinterSnowEnabled = useCallback((enabled: boolean) => {
    saveWinterSnow(enabled);
    setWinterSnowEnabledState(enabled);
  }, []);

  const replaySantaFlyby = useCallback(() => {
    setSantaFlybyNonce((n) => n + 1);
  }, []);

  const value = useMemo(
    () => ({
      appTheme,
      setAppTheme,
      winterSnowEnabled,
      setWinterSnowEnabled,
      santaFlybyNonce,
      replaySantaFlyby,
    }),
    [appTheme, setAppTheme, winterSnowEnabled, setWinterSnowEnabled, santaFlybyNonce, replaySantaFlyby]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
};

export function useAppTheme(): AppThemeContextValue {
  return useContext(AppThemeContext);
}
