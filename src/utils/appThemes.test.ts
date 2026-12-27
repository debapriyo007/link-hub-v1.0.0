import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_THEMES,
  DEFAULT_APP_THEME,
  DEFAULT_WINTER_SNOW_INTENSITY,
  clampWinterSnowIntensity,
  getAppThemeDefinition,
  getSeasonalDefaultTheme,
  getWinterSnowIntensityLabel,
  isValidAppTheme,
  isWinterSeasonMonth,
  resolveAmberWinterEffects,
  resolveAppTheme,
  resolveEffectiveAppTheme,
} from './appThemes.ts';

test('defaults registry contains only obsidian amber', () => {
  assert.equal(DEFAULT_APP_THEME, 'default');
  assert.equal(APP_THEMES.length, 1);
  assert.equal(APP_THEMES[0].id, 'default');
  assert.equal(APP_THEMES[0].name, 'Obsidian Amber');
});

test('validates and resolves manual theme ids safely, migrating legacy winter to default', () => {
  assert.equal(isValidAppTheme('default'), true);
  assert.equal(isValidAppTheme('winter'), false);
  assert.equal(isValidAppTheme('spring'), false);
  assert.equal(isValidAppTheme(null), false);
  assert.equal(isValidAppTheme(undefined), false);

  assert.equal(resolveAppTheme(null), 'default');
  assert.equal(resolveAppTheme(''), 'default');
  assert.equal(resolveAppTheme('unknown-theme'), 'default');
  assert.equal(resolveAppTheme('winter'), 'default');
  assert.equal(resolveAppTheme('default'), 'default');
});

test('always resolves effective theme to obsidian amber across all months and modes', () => {
  const dec = new Date(2026, 11, 22);
  const mar = new Date(2027, 2, 1);

  assert.equal(isWinterSeasonMonth(dec), true);
  assert.equal(isWinterSeasonMonth(mar), false);
  assert.equal(getSeasonalDefaultTheme(dec), 'default');
  assert.equal(getSeasonalDefaultTheme(mar), 'default');
  assert.equal(resolveEffectiveAppTheme('auto', 'default', dec), 'default');
  assert.equal(resolveEffectiveAppTheme('auto', 'default', mar), 'default');
  assert.equal(resolveEffectiveAppTheme('manual', 'default', dec), 'default');
  assert.equal(resolveEffectiveAppTheme('manual', 'default', mar), 'default');
});

test('returns accurate obsidian amber theme definition metadata', () => {
  const theme = getAppThemeDefinition('default');
  assert.equal(theme.id, 'default');
  assert.equal(theme.hasSnowfall, false);
  assert.equal(theme.accentHex, '#ff9000');
});

test('clamps snowfall intensity and returns human-readable labels', () => {
  assert.equal(clampWinterSnowIntensity(undefined), DEFAULT_WINTER_SNOW_INTENSITY);
  assert.equal(clampWinterSnowIntensity('bad'), DEFAULT_WINTER_SNOW_INTENSITY);
  assert.equal(clampWinterSnowIntensity(-20), 0);
  assert.equal(clampWinterSnowIntensity(140), 100);
  assert.equal(clampWinterSnowIntensity('42.6'), 43);

  assert.equal(getWinterSnowIntensityLabel(0), 'Off');
  assert.equal(getWinterSnowIntensityLabel(20), 'Light');
  assert.equal(getWinterSnowIntensityLabel(45), 'Gentle');
  assert.equal(getWinterSnowIntensityLabel(75), 'Lush');
  assert.equal(getWinterSnowIntensityLabel(100), 'Blizzard');
});

test('defaults winter & holiday effects ON in winter season and respects explicit user toggle', () => {
  const dec = new Date(2026, 11, 27);
  const jun = new Date(2027, 5, 15);

  assert.equal(resolveAmberWinterEffects(null, dec), true);
  assert.equal(resolveAmberWinterEffects(undefined, dec), true);
  assert.equal(resolveAmberWinterEffects('false', dec), false);
  assert.equal(resolveAmberWinterEffects('true', dec), true);

  assert.equal(resolveAmberWinterEffects(null, jun), false);
  assert.equal(resolveAmberWinterEffects('true', jun), true);
  assert.equal(resolveAmberWinterEffects('false', jun), false);
});
