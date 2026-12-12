import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCategorySubfolders, computeVaultStats } from './dashboardMetrics.ts';
import type { Category, LinkItem } from '../types.ts';

const SAMPLE_CATEGORIES: Category[] = [
  {
    id: 'dev',
    name: 'Development',
    slug: 'development',
    color: '#06b6d4',
    icon: 'code',
    description: '',
    isDefault: true,
    createdAt: 1,
    order: 0,
  },
  {
    id: 'secret',
    name: 'Private Vault',
    slug: 'private-vault',
    color: '#ff9000',
    icon: 'shield',
    description: '',
    isDefault: false,
    isPrivate: true,
    createdAt: 2,
    order: 1,
  },
];

const NOW = 1_750_000_000_000;

const SAMPLE_LINKS: LinkItem[] = [
  {
    id: 'l1',
    title: 'GitHub',
    url: 'https://github.com',
    categorySlug: 'development',
    description: 'Code hosting',
    tags: ['devops', 'git'],
    isFavorite: true,
    clickCount: 25,
    imageUrl: '',
    faviconUrl: '',
    createdAt: NOW - 1000 * 60 * 60 * 12,
    updatedAt: NOW - 1000 * 60 * 60 * 12,
  },
  {
    id: 'l2',
    title: 'Linear',
    url: 'https://linear.app',
    categorySlug: 'development',
    description: 'Issue tracker',
    tags: ['devops', 'workflow'],
    isFavorite: false,
    clickCount: 15,
    imageUrl: '',
    faviconUrl: '',
    createdAt: NOW - 1000 * 60 * 60 * 24 * 14,
    updatedAt: NOW - 1000 * 60 * 60 * 24 * 14,
  },
  {
    id: 'l3',
    title: 'Hidden Secret',
    url: 'https://secret.example',
    categorySlug: 'private-vault',
    description: 'Encrypted',
    tags: ['secret-tag'],
    isFavorite: false,
    clickCount: 1,
    imageUrl: '',
    faviconUrl: '',
    createdAt: NOW - 1000 * 60 * 60 * 2,
    updatedAt: NOW - 1000 * 60 * 60 * 2,
  },
];

test('buildCategorySubfolders derives sorted tag subfolders and hides locked private tags', () => {
  const privateSlugs = new Set(['private-vault']);
  const unlockedSlugs = new Set<string>();

  const folders = buildCategorySubfolders(
    SAMPLE_CATEGORIES,
    SAMPLE_LINKS,
    privateSlugs,
    unlockedSlugs
  );

  assert.equal(folders['development'].length, 3);
  assert.equal(folders['development'][0].tag, 'devops');
  assert.equal(folders['development'][0].count, 2);
  assert.equal(folders['private-vault'].length, 0);

  // When unlocked, private category tags become visible
  const unlockedFolders = buildCategorySubfolders(
    SAMPLE_CATEGORIES,
    SAMPLE_LINKS,
    privateSlugs,
    new Set(['private-vault'])
  );
  assert.equal(unlockedFolders['private-vault'].length, 1);
  assert.equal(unlockedFolders['private-vault'][0].label, 'Secret Tag');
});

test('computeVaultStats returns deterministic counts, percentages, and 7-point sparklines', () => {
  const publicLinks = SAMPLE_LINKS.filter((l) => l.categorySlug !== 'private-vault');
  const stats = computeVaultStats(publicLinks, SAMPLE_CATEGORIES, NOW);

  assert.equal(stats.totalLinks, 2);
  assert.equal(stats.totalLinksTrend, '+50%');
  assert.equal(stats.favoritesCount, 1);
  assert.equal(stats.favoritesTrend, '50%');
  assert.equal(stats.categoriesCount, 2);
  assert.equal(stats.sharedSpacesCount, 1);
  assert.equal(stats.totalLinksSparkline.length, 7);
  assert.equal(stats.favoritesSparkline.length, 7);
  assert.equal(stats.categoriesSparkline.length, 7);
  assert.equal(stats.sharedSpacesSparkline.length, 7);
});
