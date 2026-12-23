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
  resolveAppTheme,
  resolveEffectiveAppTheme,
} from './appThemes.ts';

test('defaults registry includes obsidian amber and winter frost', () => {
  assert.equal(DEFAULT_APP_THEME, 'default');
  assert.ok(APP_THEMES.some((t) => t.id === 'default'));
  assert.ok(APP_THEMES.some((t) => t.id === 'winter'));
  assert.equal(APP_THEMES.length >= 2, true);
});

test('validates and resolves manual theme ids safely', () => {
  assert.equal(isValidAppTheme('default'), true);
  assert.equal(isValidAppTheme('winter'), true);
  assert.equal(isValidAppTheme('spring'), false);
  assert.equal(isValidAppTheme(null), false);
  assert.equal(isValidAppTheme(undefined), false);

  assert.equal(resolveAppTheme(null), 'default');
  assert.equal(resolveAppTheme(''), 'default');
  assert.equal(resolveAppTheme('unknown-theme'), 'default');
  assert.equal(resolveAppTheme('winter'), 'winter');
  assert.equal(resolveAppTheme('default'), 'default');
});

test('automatically selects winter frost during Dec, Jan, and Feb and default otherwise', () => {
  // Winter months
  assert.equal(isWinterSeasonMonth(new Date(2026, 11, 22)), true); // Dec
  assert.equal(isWinterSeasonMonth(new Date(2027, 0, 15)), true);  // Jan
  assert.equal(isWinterSeasonMonth(new Date(2027, 1, 28)), true);  // Feb
  assert.equal(getSeasonalDefaultTheme(new Date(2026, 11, 22)), 'winter');

  // Non-winter months
  assert.equal(isWinterSeasonMonth(new Date(2027, 2, 1)), false);  // Mar
  assert.equal(isWinterSeasonMonth(new Date(2027, 5, 15)), false); // Jun
  assert.equal(isWinterSeasonMonth(new Date(2027, 8, 10)), false); // Sep
  assert.equal(isWinterSeasonMonth(new Date(2026, 10, 30)), false); // Nov
  assert.equal(getSeasonalDefaultTheme(new Date(2027, 2, 1)), 'default');
});

test('respects auto mode switching and manual override', () => {
  const dec = new Date(2026, 11, 22);
  const mar = new Date(2027, 2, 1);

  assert.equal(resolveEffectiveAppTheme('auto', 'default', dec), 'winter');
  assert.equal(resolveEffectiveAppTheme('auto', 'winter', mar), 'default');
  assert.equal(resolveEffectiveAppTheme('manual', 'default', dec), 'default');
  assert.equal(resolveEffectiveAppTheme('manual', 'winter', mar), 'winter');
});

test('returns accurate theme definition metadata', () => {
  const winter = getAppThemeDefinition('winter');
  assert.equal(winter.id, 'winter');
  assert.equal(winter.hasSnowfall, true);
  assert.equal(winter.accentHex, '#38bdf8');

  const fallback = getAppThemeDefinition('default');
  assert.equal(fallback.id, 'default');
  assert.equal(fallback.hasSnowfall, false);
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
