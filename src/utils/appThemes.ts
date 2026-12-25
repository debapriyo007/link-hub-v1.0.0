export type AppThemeId = 'default' | 'winter';
export type AppThemeMode = 'auto' | 'manual';

export interface AppThemeDefinition {
  id: AppThemeId;
  name: string;
  tagline: string;
  description: string;
  seasonBadge?: string;
  accentHex: string;
  accentSecondaryHex: string;
  surfaceHex: string;
  backgroundHex: string;
  foregroundOnAccent: string;
  hasSnowfall: boolean;
  previewSwatches: readonly [string, string, string, string];
}

export const APP_THEME_STORAGE_KEY = 'linkhub_app_theme';
export const APP_THEME_MODE_STORAGE_KEY = 'linkhub_app_theme_mode';
export const WINTER_SNOW_STORAGE_KEY = 'linkhub_winter_snow';
export const WINTER_SNOW_INTENSITY_STORAGE_KEY = 'linkhub_winter_snow_intensity';
export const DEFAULT_WINTER_SNOW_INTENSITY = 75;
export const DEFAULT_APP_THEME: AppThemeId = 'default';
export const WINTER_SEASON_MONTHS: readonly number[] = [11, 0, 1]; // Dec, Jan, Feb (0-indexed)

export const APP_THEMES: readonly AppThemeDefinition[] = [
  {
    id: 'default',
    name: 'Obsidian Amber',
    tagline: 'Standard (Mar–Nov)',
    description: 'Deep obsidian surfaces paired with crisp LinkHub amber accents and high-contrast clarity.',
    accentHex: '#ff9000',
    accentSecondaryHex: '#ffa31a',
    surfaceHex: '#18181b',
    backgroundHex: '#0a0a0c',
    foregroundOnAccent: '#000000',
    hasSnowfall: false,
    previewSwatches: ['#0a0a0c', '#18181b', '#ff9000', '#ffa31a'],
  },
  {
    id: 'winter',
    name: 'Winter Frost',
    tagline: 'Seasonal (Dec–Feb)',
    description: 'Arctic midnight navy with glacial cyan glow, festive Santa-hat branding, and falling snow.',
    seasonBadge: 'Seasonal',
    accentHex: '#38bdf8',
    accentSecondaryHex: '#7dd3fc',
    surfaceHex: '#0c1626',
    backgroundHex: '#040a14',
    foregroundOnAccent: '#04101f',
    hasSnowfall: true,
    previewSwatches: ['#040a14', '#0c1626', '#38bdf8', '#bae6fd'],
  },
] as const;

export function isValidAppTheme(value: unknown): value is AppThemeId {
  return typeof value === 'string' && APP_THEMES.some((theme) => theme.id === value);
}

export function resolveAppTheme(value: unknown): AppThemeId {
  return isValidAppTheme(value) ? value : DEFAULT_APP_THEME;
}

export function isWinterSeasonMonth(date: Date = new Date()): boolean {
  const month = date.getMonth();
  return WINTER_SEASON_MONTHS.includes(month);
}

export function getSeasonalDefaultTheme(date: Date = new Date()): AppThemeId {
  return isWinterSeasonMonth(date) ? 'winter' : 'default';
}

export function resolveEffectiveAppTheme(
  mode: AppThemeMode,
  manualTheme: AppThemeId,
  date: Date = new Date()
): AppThemeId {
  if (mode === 'auto') {
    return getSeasonalDefaultTheme(date);
  }
  return resolveAppTheme(manualTheme);
}

export function getAppThemeDefinition(id: AppThemeId): AppThemeDefinition {
  return APP_THEMES.find((theme) => theme.id === id) ?? APP_THEMES[0];
}

export function getStoredAppThemeMode(): AppThemeMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(APP_THEME_MODE_STORAGE_KEY);
    if (raw === 'manual' || raw === 'auto') return raw;
    return 'auto';
  } catch {
    return 'auto';
  }
}

export function saveAppThemeMode(mode: AppThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APP_THEME_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function getStoredAppTheme(): AppThemeId {
  if (typeof window === 'undefined') return getSeasonalDefaultTheme();
  try {
    return resolveAppTheme(window.localStorage.getItem(APP_THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_APP_THEME;
  }
}

export function getEffectiveStoredAppTheme(date: Date = new Date()): AppThemeId {
  return resolveEffectiveAppTheme(getStoredAppThemeMode(), getStoredAppTheme(), date);
}

export function saveAppTheme(id: AppThemeId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APP_THEME_STORAGE_KEY, resolveAppTheme(id));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function getStoredWinterSnow(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(WINTER_SNOW_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveWinterSnow(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WINTER_SNOW_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function clampWinterSnowIntensity(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return DEFAULT_WINTER_SNOW_INTENSITY;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function getWinterSnowIntensityLabel(intensity: number): string {
  const clamped = clampWinterSnowIntensity(intensity);
  if (clamped === 0) return 'Off';
  if (clamped < 30) return 'Light';
  if (clamped < 60) return 'Gentle';
  if (clamped < 85) return 'Lush';
  return 'Blizzard';
}

export function getStoredWinterSnowIntensity(): number {
  if (typeof window === 'undefined') return DEFAULT_WINTER_SNOW_INTENSITY;
  try {
    const raw = window.localStorage.getItem(WINTER_SNOW_INTENSITY_STORAGE_KEY);
    if (raw === null) return DEFAULT_WINTER_SNOW_INTENSITY;
    return clampWinterSnowIntensity(raw);
  } catch {
    return DEFAULT_WINTER_SNOW_INTENSITY;
  }
}

export function saveWinterSnowIntensity(intensity: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      WINTER_SNOW_INTENSITY_STORAGE_KEY,
      String(clampWinterSnowIntensity(intensity))
    );
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export const AMBER_WINTER_EFFECTS_STORAGE_KEY = 'linkhub_amber_winter_effects';

export function getStoredAmberWinterEffects(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AMBER_WINTER_EFFECTS_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveAmberWinterEffects(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AMBER_WINTER_EFFECTS_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}
