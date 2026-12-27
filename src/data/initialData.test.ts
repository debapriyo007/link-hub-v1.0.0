import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CATEGORIES, INITIAL_LINKS } from './initialData.ts';
import { validateBookmarkImageUrl } from '../utils/thumbnailUtils.ts';

test('INITIAL_LINKS contains 10 curated starter bookmarks covering all 5 default categories', () => {
  assert.equal(INITIAL_LINKS.length, 10);

  const categorySlugs = new Set(INITIAL_CATEGORIES.map((c) => c.slug));
  const usedSlugs = new Set<string>();
  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();

  for (const link of INITIAL_LINKS) {
    assert.ok(!seenIds.has(link.id), `Duplicate starter link id: ${link.id}`);
    seenIds.add(link.id);

    assert.match(link.id, /^[a-zA-Z0-9_-]{1,128}$/, `Invalid id format: ${link.id}`);
    assert.ok(link.title.trim().length > 0 && link.title.length <= 160);
    assert.ok(link.description.trim().length > 0 && link.description.length <= 1000);
    assert.ok(Array.isArray(link.tags) && link.tags.length >= 1 && link.tags.length <= 10);
    assert.ok(categorySlugs.has(link.categorySlug), `Unknown categorySlug: ${link.categorySlug}`);
    usedSlugs.add(link.categorySlug);

    assert.match(link.url, /^https:\/\//);
    assert.ok(!seenUrls.has(link.url), `Duplicate starter URL: ${link.url}`);
    seenUrls.add(link.url);

    // Must pass Firestore rules regex (^https?://.*) and thumbnail validator
    assert.ok(link.imageUrl && link.imageUrl.length <= 2048, `Missing imageUrl for ${link.id}`);
    assert.match(link.imageUrl, /^https:\/\//, `Non-HTTPS imageUrl for ${link.id}`);
    assert.equal(validateBookmarkImageUrl(link.imageUrl).valid, true);

    assert.ok(link.faviconUrl && /^https:\/\//.test(link.faviconUrl), `Missing faviconUrl for ${link.id}`);
  }

  // Every starter category should start with at least 1 link (both productive + entertainment)
  for (const slug of categorySlugs) {
    assert.ok(usedSlugs.has(slug), `Default category '${slug}' has no starter link`);
  }
  const entertainmentCount = INITIAL_LINKS.filter((l) => l.categorySlug === 'entertainment').length;
  assert.ok(entertainmentCount >= 2, 'Expected at least 2 entertainment starter links');
});
