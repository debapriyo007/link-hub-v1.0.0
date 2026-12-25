import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AMBER_WINTER_EFFECTS_STORAGE_KEY,
  APP_THEME_MODE_STORAGE_KEY,
  APP_THEME_STORAGE_KEY,
  AppThemeId,
  AppThemeMode,
  WINTER_SNOW_INTENSITY_STORAGE_KEY,
  WINTER_SNOW_STORAGE_KEY,
  DEFAULT_WINTER_SNOW_INTENSITY,
  clampWinterSnowIntensity,
  getSeasonalDefaultTheme,
  getStoredAmberWinterEffects,
  getStoredAppTheme,
  getStoredAppThemeMode,
  getStoredWinterSnow,
  getStoredWinterSnowIntensity,
  resolveEffectiveAppTheme,
  saveAmberWinterEffects,
  saveAppTheme,
  saveAppThemeMode,
  saveWinterSnow,
  saveWinterSnowIntensity,
} from '../utils/appThemes.ts';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

export interface SnowPreferencesPayload {
  winterSnowEnabled: boolean;
  winterSnowIntensity: number;
}

export interface SnowPreferenceUpdateOptions {
  flush?: boolean;
}

export type SnowPreferencesSaver = (
  prefs: SnowPreferencesPayload,
  options?: SnowPreferenceUpdateOptions
) => void;

interface AppThemeContextValue {
  appTheme: AppThemeId;
  themeMode: AppThemeMode;
  seasonalTheme: AppThemeId;
  setAppTheme: (nextTheme: AppThemeId, origin?: ThemeTransitionOrigin) => void;
  setAutoSeasonalTheme: (origin?: ThemeTransitionOrigin) => void;
  winterSnowEnabled: boolean;
  setWinterSnowEnabled: (enabled: boolean, options?: SnowPreferenceUpdateOptions) => void;
  winterSnowIntensity: number;
  setWinterSnowIntensity: (intensity: number, options?: SnowPreferenceUpdateOptions) => void;
  setWinterSnowState: (
    enabled: boolean,
    intensity: number,
    options?: SnowPreferenceUpdateOptions
  ) => void;
  /** Whether festive winter effects (snow, card snow caps, fairy lights, Santa hat, Santa flyby) are enabled on Obsidian Amber */
  amberWinterEffectsEnabled: boolean;
  setAmberWinterEffectsEnabled: (enabled: boolean) => void;
  /** Derived convenience flag: true when Winter Frost is active OR when festive winter effects are enabled on Obsidian Amber */
  winterEffectsEnabled: boolean;
  flushSnowPreferences: () => void;
  hydrateSnowPreferences: (prefs: { enabled?: boolean; intensity?: number }) => void;
  registerSnowPreferencesSaver: (saver: SnowPreferencesSaver | null) => void;
  santaFlybyNonce: number;
  replaySantaFlyby: () => void;
  stopSantaFlyby: () => void;
}

const DEFAULT_CONTEXT_VALUE: AppThemeContextValue = {
  appTheme: getSeasonalDefaultTheme(),
  themeMode: 'auto',
  seasonalTheme: getSeasonalDefaultTheme(),
  setAppTheme: () => {},
  setAutoSeasonalTheme: () => {},
  winterSnowEnabled: true,
  setWinterSnowEnabled: () => {},
  winterSnowIntensity: DEFAULT_WINTER_SNOW_INTENSITY,
  setWinterSnowIntensity: () => {},
  setWinterSnowState: () => {},
  amberWinterEffectsEnabled: false,
  setAmberWinterEffectsEnabled: () => {},
  winterEffectsEnabled: getSeasonalDefaultTheme() === 'winter',
  flushSnowPreferences: () => {},
  hydrateSnowPreferences: () => {},
  registerSnowPreferencesSaver: () => {},
  santaFlybyNonce: 0,
  replaySantaFlyby: () => {},
  stopSantaFlyby: () => {},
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
  const [themeMode, setThemeModeState] = useState<AppThemeMode>(() => getStoredAppThemeMode());
  const [manualTheme, setManualThemeState] = useState<AppThemeId>(() => getStoredAppTheme());
  const [seasonalTheme, setSeasonalThemeState] = useState<AppThemeId>(() =>
    getSeasonalDefaultTheme()
  );
  const [winterSnowEnabled, setWinterSnowEnabledState] = useState<boolean>(() =>
    getStoredWinterSnow()
  );
  const [winterSnowIntensity, setWinterSnowIntensityState] = useState<number>(() =>
    getStoredWinterSnowIntensity()
  );
  const [amberWinterEffectsEnabled, setAmberWinterEffectsState] = useState<boolean>(() =>
    getStoredAmberWinterEffects()
  );
  const [santaFlybyNonce, setSantaFlybyNonce] = useState<number>(0);

  const winterSnowEnabledRef = useRef<boolean>(winterSnowEnabled);
  const winterSnowIntensityRef = useRef<number>(winterSnowIntensity);
  const snowSaverRef = useRef<SnowPreferencesSaver | null>(null);

  winterSnowEnabledRef.current = winterSnowEnabled;
  winterSnowIntensityRef.current = winterSnowIntensity;

  const appTheme = useMemo(
    () => resolveEffectiveAppTheme(themeMode, manualTheme, new Date()),
    // Re-evaluate whenever seasonalTheme updates across month boundaries
    [themeMode, manualTheme, seasonalTheme]
  );

  const winterEffectsEnabled = appTheme === 'winter' || amberWinterEffectsEnabled;

  // Sync attribute on mount and whenever effective theme changes
  useEffect(() => {
    applyThemeToDocument(appTheme);
  }, [appTheme]);

  // Automatically detect month changes (e.g., Feb 28 -> Mar 1 or Nov 30 -> Dec 1)
  useEffect(() => {
    const checkSeason = () => {
      const nextSeasonal = getSeasonalDefaultTheme(new Date());
      setSeasonalThemeState((prev) => (prev !== nextSeasonal ? nextSeasonal : prev));
    };

    const intervalId = window.setInterval(checkSeason, 60 * 60 * 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkSeason();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Sync across multiple browser tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === APP_THEME_MODE_STORAGE_KEY) {
        setThemeModeState(getStoredAppThemeMode());
      } else if (event.key === APP_THEME_STORAGE_KEY) {
        setManualThemeState(getStoredAppTheme());
      } else if (event.key === WINTER_SNOW_STORAGE_KEY) {
        setWinterSnowEnabledState(getStoredWinterSnow());
      } else if (event.key === WINTER_SNOW_INTENSITY_STORAGE_KEY) {
        setWinterSnowIntensityState(getStoredWinterSnowIntensity());
      } else if (event.key === AMBER_WINTER_EFFECTS_STORAGE_KEY) {
        setAmberWinterEffectsState(getStoredAmberWinterEffects());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const runWithTransition = useCallback(
    (commit: () => void, shouldAnimate: boolean, origin?: ThemeTransitionOrigin) => {
      if (!shouldAnimate || typeof document === 'undefined' || typeof window === 'undefined') {
        commit();
        return;
      }

      const prefersReducedMotion = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      if (prefersReducedMotion || typeof document.startViewTransition !== 'function') {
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
            // Transition aborted or unsupported; state is already committed
          });
      } catch {
        commit();
      }
    },
    []
  );

  const setAppTheme = useCallback(
    (nextTheme: AppThemeId, origin?: ThemeTransitionOrigin) => {
      const themeChanged = nextTheme !== appTheme;
      const commit = () => {
        saveAppThemeMode('manual');
        saveAppTheme(nextTheme);
        applyThemeToDocument(nextTheme);
        setThemeModeState('manual');
        setManualThemeState(nextTheme);
      };
      runWithTransition(commit, themeChanged, origin);
    },
    [appTheme, runWithTransition]
  );

  const setAutoSeasonalTheme = useCallback(
    (origin?: ThemeTransitionOrigin) => {
      const nextSeasonal = getSeasonalDefaultTheme(new Date());
      const themeChanged = nextSeasonal !== appTheme;
      const commit = () => {
        saveAppThemeMode('auto');
        setSeasonalThemeState(nextSeasonal);
        setThemeModeState('auto');
        applyThemeToDocument(nextSeasonal);
      };
      runWithTransition(commit, themeChanged, origin);
    },
    [appTheme, runWithTransition]
  );

  const setWinterSnowState = useCallback(
    (enabled: boolean, intensity: number, options?: SnowPreferenceUpdateOptions) => {
      const clamped = clampWinterSnowIntensity(intensity);
      winterSnowEnabledRef.current = enabled;
      winterSnowIntensityRef.current = clamped;
      saveWinterSnow(enabled);
      saveWinterSnowIntensity(clamped);
      setWinterSnowEnabledState(enabled);
      setWinterSnowIntensityState(clamped);
      snowSaverRef.current?.(
        { winterSnowEnabled: enabled, winterSnowIntensity: clamped },
        options
      );
    },
    []
  );

  const setWinterSnowEnabled = useCallback(
    (enabled: boolean, options?: SnowPreferenceUpdateOptions) => {
      setWinterSnowState(enabled, winterSnowIntensityRef.current, options);
    },
    [setWinterSnowState]
  );

  const setWinterSnowIntensity = useCallback(
    (intensity: number, options?: SnowPreferenceUpdateOptions) => {
      setWinterSnowState(winterSnowEnabledRef.current, intensity, options);
    },
    [setWinterSnowState]
  );

  const flushSnowPreferences = useCallback(() => {
    snowSaverRef.current?.(
      {
        winterSnowEnabled: winterSnowEnabledRef.current,
        winterSnowIntensity: winterSnowIntensityRef.current,
      },
      { flush: true }
    );
  }, []);

  const hydrateSnowPreferences = useCallback(
    (prefs: { enabled?: boolean; intensity?: number }) => {
      if (typeof prefs.enabled === 'boolean') {
        winterSnowEnabledRef.current = prefs.enabled;
        saveWinterSnow(prefs.enabled);
        setWinterSnowEnabledState((prev) => (prev !== prefs.enabled ? prefs.enabled! : prev));
      }
      if (typeof prefs.intensity === 'number' && Number.isFinite(prefs.intensity)) {
        const clamped = clampWinterSnowIntensity(prefs.intensity);
        winterSnowIntensityRef.current = clamped;
        saveWinterSnowIntensity(clamped);
        setWinterSnowIntensityState((prev) => (prev !== clamped ? clamped : prev));
      }
    },
    []
  );

  const registerSnowPreferencesSaver = useCallback((saver: SnowPreferencesSaver | null) => {
    snowSaverRef.current = saver;
  }, []);

  const replaySantaFlyby = useCallback(() => {
    setSantaFlybyNonce((n) => n + 1);
  }, []);

  const stopSantaFlyby = useCallback(() => {
    setSantaFlybyNonce(0);
  }, []);

  const setAmberWinterEffectsEnabled = useCallback((enabled: boolean) => {
    saveAmberWinterEffects(enabled);
    setAmberWinterEffectsState(enabled);
    if (!enabled) {
      setSantaFlybyNonce(0);
    }
  }, []);

  const value = useMemo(
    () => ({
      appTheme,
      themeMode,
      seasonalTheme,
      setAppTheme,
      setAutoSeasonalTheme,
      winterSnowEnabled,
      setWinterSnowEnabled,
      winterSnowIntensity,
      setWinterSnowIntensity,
      setWinterSnowState,
      amberWinterEffectsEnabled,
      setAmberWinterEffectsEnabled,
      winterEffectsEnabled,
      flushSnowPreferences,
      hydrateSnowPreferences,
      registerSnowPreferencesSaver,
      santaFlybyNonce,
      replaySantaFlyby,
      stopSantaFlyby,
    }),
    [
      appTheme,
      themeMode,
      seasonalTheme,
      setAppTheme,
      setAutoSeasonalTheme,
      winterSnowEnabled,
      setWinterSnowEnabled,
      winterSnowIntensity,
      setWinterSnowIntensity,
      setWinterSnowState,
      amberWinterEffectsEnabled,
      setAmberWinterEffectsEnabled,
      winterEffectsEnabled,
      flushSnowPreferences,
      hydrateSnowPreferences,
      registerSnowPreferencesSaver,
      santaFlybyNonce,
      replaySantaFlyby,
      stopSantaFlyby,
    ]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
};

export function useAppTheme(): AppThemeContextValue {
  return useContext(AppThemeContext);
}
