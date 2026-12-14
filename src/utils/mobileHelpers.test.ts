import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatMobileRelativeDate,
  formatMobileRecentTime,
  filterLinksAddedWithinHours,
  getMobileVisibleCategories,
  pushRecentSearch,
  filterMobileSearchLinks,
  extractPopularTags,
} from './mobileHelpers';
import { Category, LinkItem } from '../types';

const NOW = 1_750_000_000_000;
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const SAMPLE_LINKS: LinkItem[] = [
  {
    id: '1',
    title: 'WallpaperFlare',
    url: 'https://wallpaperflare.com',
    categorySlug: 'productivity',
    description: 'High-quality wallpapers for all devices',
    tags: ['wallpaper', 'hd', 'nature'],
    isFavorite: true,
    createdAt: NOW - 2 * DAY,
    updatedAt: NOW - 2 * DAY,
    clickCount: 10,
    imageUrl: '',
    faviconUrl: '',
  },
  {
    id: '2',
    title: 'GitHub Docs',
    url: 'https://docs.github.com',
    categorySlug: 'development',
    description: 'Developer documentation and CI guides',
    tags: ['docs', 'git', 'hd'],
    isFavorite: false,
    createdAt: NOW - 1 * DAY,
    updatedAt: NOW - 1 * DAY,
    clickCount: 4,
    imageUrl: '',
    faviconUrl: '',
  },
  {
    id: '3',
    title: 'Animesalt Reference',
    url: 'https://animesalt.example',
    categorySlug: 'anime',
    description: 'Curated resources for anime fans',
    tags: ['anime', 'reference'],
    isFavorite: true,
    createdAt: NOW - 2 * HOUR,
    updatedAt: NOW - 2 * HOUR,
    clickCount: 7,
    imageUrl: '',
    faviconUrl: '',
  },
  {
    id: '4',
    title: 'Fresh Link 20m Ago',
    url: 'https://fresh.example',
    categorySlug: 'development',
    description: 'Just added bookmark',
    tags: ['fresh'],
    isFavorite: false,
    createdAt: NOW - 20 * MINUTE,
    updatedAt: NOW - 20 * MINUTE,
    clickCount: 1,
    imageUrl: '',
    faviconUrl: '',
  },
  {
    id: '5',
    title: 'Just Over 3h Ago',
    url: 'https://older.example',
    categorySlug: 'development',
    description: 'Outside 3-hour window',
    tags: ['old'],
    isFavorite: false,
    createdAt: NOW - (3 * HOUR + 2 * MINUTE),
    updatedAt: NOW - (3 * HOUR + 2 * MINUTE),
    clickCount: 1,
    imageUrl: '',
    faviconUrl: '',
  },
];

const SAMPLE_CATEGORIES: Category[] = [
  { id: 'c1', name: 'Study', slug: 'study', color: '#3b82f6', icon: 'graduation-cap', description: '', isDefault: true, order: 0, createdAt: 1 },
  { id: 'c2', name: 'Development', slug: 'development', color: '#06b6d4', icon: 'code', description: '', isDefault: true, order: 1, createdAt: 2 },
  { id: 'c3', name: 'Entertainment', slug: 'entertainment', color: '#ff9000', icon: 'film', description: '', isDefault: true, order: 2, createdAt: 3 },
  { id: 'c4', name: 'Documentation', slug: 'documentation', color: '#10b981', icon: 'documentation', description: '', isDefault: true, order: 3, createdAt: 4 },
  { id: 'c5', name: 'Reading', slug: 'reading', color: '#ec4899', icon: 'bookmark', description: '', isDefault: true, order: 4, createdAt: 5 },
];

test('formatMobileRelativeDate produces Today, Yesterday, and Nd ago accurately', () => {
  assert.equal(formatMobileRelativeDate(NOW - 2 * HOUR, NOW), 'Today');
  assert.equal(formatMobileRelativeDate(NOW - 26 * HOUR, NOW), 'Yesterday');
  assert.equal(formatMobileRelativeDate(NOW - 2 * DAY - HOUR, NOW), '2d ago');
  assert.equal(formatMobileRelativeDate(NOW - 45 * DAY, NOW), '1mo ago');
});

test('formatMobileRecentTime formats recent notification timestamps accurately', () => {
  assert.equal(formatMobileRecentTime(NOW - 20 * 1000, NOW), 'Just now');
  assert.equal(formatMobileRecentTime(NOW - 18 * MINUTE, NOW), '18m ago');
  assert.equal(formatMobileRecentTime(NOW - 2 * HOUR, NOW), '2h ago');
  assert.equal(formatMobileRecentTime(NOW - (1 * HOUR + 15 * MINUTE), NOW), '1h 15m ago');
});

test('filterLinksAddedWithinHours strictly includes only links from the last 3 hours', () => {
  const recent = filterLinksAddedWithinHours(SAMPLE_LINKS, 3, NOW);
  assert.deepEqual(
    recent.map((l) => l.id),
    ['4', '3']
  );
});

test('getMobileVisibleCategories collapses 5+ categories cleanly and keeps active category visible', () => {
  const collapsed = getMobileVisibleCategories(SAMPLE_CATEGORIES, 'all', false, 3);
  assert.equal(collapsed.canExpand, true);
  assert.equal(collapsed.visible.length, 3);
  assert.equal(collapsed.hiddenCount, 2);

  const promoted = getMobileVisibleCategories(SAMPLE_CATEGORIES, 'reading', false, 3);
  assert.equal(promoted.visible.some((c) => c.slug === 'reading'), true);
  assert.equal(promoted.visible.length, 3);
  assert.equal(promoted.hiddenCount, 2);

  const expanded = getMobileVisibleCategories(SAMPLE_CATEGORIES, 'all', true, 3);
  assert.equal(expanded.visible.length, 5);
  assert.equal(expanded.hiddenCount, 0);

  const small = getMobileVisibleCategories(SAMPLE_CATEGORIES.slice(0, 4), 'all', false, 3);
  assert.equal(small.canExpand, false);
  assert.equal(small.visible.length, 4);
});

test('pushRecentSearch trims, deduplicates case-insensitively, and caps length', () => {
  const step1 = pushRecentSearch(['anime', 'docs'], '  Docs  ', 4);
  assert.deepEqual(step1, ['Docs', 'anime']);

  const step2 = pushRecentSearch(['a', 'b', 'c'], 'd', 3);
  assert.deepEqual(step2, ['d', 'a', 'b']);

  const step3 = pushRecentSearch(['a'], '   ', 3);
  assert.deepEqual(step3, ['a']);
});

test('filterMobileSearchLinks filters by text, category, favorites, and tag', () => {
  assert.equal(filterMobileSearchLinks(SAMPLE_LINKS, 'wallpaper').length, 1);
  assert.equal(filterMobileSearchLinks(SAMPLE_LINKS, '#docs').length, 1);
  assert.equal(filterMobileSearchLinks(SAMPLE_LINKS, '', 'starred').length, 2);
  assert.equal(filterMobileSearchLinks(SAMPLE_LINKS, '', 'development').length, 3);
  assert.equal(filterMobileSearchLinks(SAMPLE_LINKS, '', 'all', 'hd').length, 2);
  assert.equal(
    filterMobileSearchLinks(SAMPLE_LINKS, 'github', 'development', 'docs').length,
    1
  );
  assert.equal(
    filterMobileSearchLinks(SAMPLE_LINKS, 'github', 'anime', null).length,
    0
  );
});

test('extractPopularTags returns tags ordered by descending frequency', () => {
  const tags = extractPopularTags(SAMPLE_LINKS, 3);
  assert.equal(tags[0], 'hd');
  assert.equal(tags.length, 3);
});
