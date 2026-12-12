import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORY_ICONS,
  FEATURED_CATEGORY_ICONS,
  CATEGORY_ICON_GROUPS,
  resolveCategoryIconEntry,
  filterCategoryIcons,
} from './categoryIcons.ts';

test('catalog exposes at least 30 featured icons and 150+ total Hugeicons with unique ids', () => {
  assert.ok(
    FEATURED_CATEGORY_ICONS.length >= 30,
    `Expected at least 30 featured icons, got ${FEATURED_CATEGORY_ICONS.length}`
  );
  assert.ok(
    CATEGORY_ICONS.length >= 150,
    `Expected at least 150 total Hugeicons, got ${CATEGORY_ICONS.length}`
  );

  const seenIds = new Set<string>();
  const validGroups = new Set(CATEGORY_ICON_GROUPS.map((g) => g.id));

  for (const entry of CATEGORY_ICONS) {
    assert.ok(entry.id.length > 0, 'Icon id must be non-empty');
    assert.ok(!seenIds.has(entry.id), `Duplicate icon id found: ${entry.id}`);
    seenIds.add(entry.id);
    assert.ok(validGroups.has(entry.group), `Invalid group ${entry.group} for ${entry.id}`);
    assert.ok(Array.isArray(entry.icon) && entry.icon.length > 0, `Invalid Hugeicon payload for ${entry.id}`);
  }
});

test('resolveCategoryIconEntry maps legacy category slugs and falls back safely', () => {
  assert.equal(resolveCategoryIconEntry('entertainment').id, 'clapperboard');
  assert.equal(resolveCategoryIconEntry('study').id, 'graduation-cap');
  assert.equal(resolveCategoryIconEntry('development').id, 'code');
  assert.equal(resolveCategoryIconEntry('reading').id, 'bookmark');
  assert.equal(resolveCategoryIconEntry('adult').id, '18+');
  assert.equal(resolveCategoryIconEntry('airplane').id, 'airplane');
  assert.equal(resolveCategoryIconEntry('unknown-missing-slug').id, 'folder');
  assert.equal(resolveCategoryIconEntry('').id, 'folder');
});

test('filterCategoryIcons searches across labels, ids, groups, and rich keywords', () => {
  const movieMatches = filterCategoryIcons('movie');
  assert.ok(movieMatches.some((e) => e.id === 'clapperboard'));
  assert.ok(movieMatches.some((e) => e.id === 'film'));

  const cryptoMatches = filterCategoryIcons('crypto');
  assert.ok(cryptoMatches.some((e) => e.id === 'bitcoin'));
  assert.ok(cryptoMatches.some((e) => e.id === 'crypto'));

  const gymMatches = filterCategoryIcons('gym');
  assert.ok(gymMatches.some((e) => e.id === 'dumbbell'));

  const techOnly = filterCategoryIcons('', 'tech');
  assert.ok(techOnly.length > 15);
  assert.ok(techOnly.every((e) => e.group === 'tech'));

  const noMatches = filterCategoryIcons('zzzz-nonexistent-icon-xyz');
  assert.equal(noMatches.length, 0);
});
