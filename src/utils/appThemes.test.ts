import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_THEMES,
  DEFAULT_APP_THEME,
  getAppThemeDefinition,
  isValidAppTheme,
  resolveAppTheme,
} from './appThemes.ts';

test('defaults to obsidian amber and includes winter frost', () => {
  assert.equal(DEFAULT_APP_THEME, 'default');
  assert.ok(APP_THEMES.some((t) => t.id === 'default'));
  assert.ok(APP_THEMES.some((t) => t.id === 'winter'));
  assert.equal(APP_THEMES.length >= 2, true);
});

test('validates and resolves theme ids safely without auto-activating winter', () => {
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

test('returns accurate theme definition metadata and fallback', () => {
  const winter = getAppThemeDefinition('winter');
  assert.equal(winter.id, 'winter');
  assert.equal(winter.hasSnowfall, true);
  assert.equal(winter.accentHex, '#38bdf8');

  const fallback = getAppThemeDefinition('default');
  assert.equal(fallback.id, 'default');
  assert.equal(fallback.hasSnowfall, false);
});
