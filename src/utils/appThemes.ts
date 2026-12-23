export type AppThemeId = 'default' | 'winter';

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
export const WINTER_SNOW_STORAGE_KEY = 'linkhub_winter_snow';
export const DEFAULT_APP_THEME: AppThemeId = 'default';

export const APP_THEMES: readonly AppThemeDefinition[] = [
  {
    id: 'default',
    name: 'Obsidian Amber',
    tagline: 'Signature classic',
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
    tagline: 'Seasonal edition',
    description: 'Arctic midnight navy with glacial cyan glow, crystalline winter branding, and gentle falling snow.',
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

export function getAppThemeDefinition(id: AppThemeId): AppThemeDefinition {
  return APP_THEMES.find((theme) => theme.id === id) ?? APP_THEMES[0];
}

export function getStoredAppTheme(): AppThemeId {
  if (typeof window === 'undefined') return DEFAULT_APP_THEME;
  try {
    return resolveAppTheme(window.localStorage.getItem(APP_THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_APP_THEME;
  }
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
