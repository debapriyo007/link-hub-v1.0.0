import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeUrl,
  extractDomain,
  generateQuickCode,
  verifyPin,
  filterAndSortLinks,
  exportLinksToHtmlBookmarks,
  parseHtmlBookmarks,
} from './vaultLogic.ts';
import { LinkItem } from '../types.ts';

const dummyLinks: LinkItem[] = [
  {
    id: '1',
    title: 'Hacker News',
    url: 'https://news.ycombinator.com',
    categorySlug: 'information',
    description: 'Tech news and discussions',
    tags: ['tech', 'news'],
    isFavorite: false,
    clickCount: 10,
    imageUrl: '',
    faviconUrl: '',
    createdAt: 1000,
    updatedAt: 1000,
  },
  {
    id: '2',
    title: 'YouTube Hub',
    url: 'https://youtube.com',
    categorySlug: 'entertainment',
    description: 'Video streaming and podcasts',
    tags: ['video', 'music'],
    isFavorite: true,
    clickCount: 50,
    imageUrl: '',
    faviconUrl: '',
    createdAt: 2000,
    updatedAt: 2000,
  },
  {
    id: '3',
    title: 'GitHub Dev',
    url: 'https://github.com',
    categorySlug: 'study',
    description: 'Code repositories and git projects',
    tags: ['coding', 'git'],
    isFavorite: true,
    clickCount: 30,
    imageUrl: '',
    faviconUrl: '',
    createdAt: 3000,
    updatedAt: 3000,
  },
];

test('normalizeUrl prepends https:// if missing', () => {
  assert.equal(normalizeUrl('example.com'), 'https://example.com');
  assert.equal(normalizeUrl('https://example.com'), 'https://example.com');
  assert.equal(normalizeUrl('http://test.org/path'), 'http://test.org/path');
});

test('extractDomain strips www and handles pathnames', () => {
  assert.equal(extractDomain('https://www.google.com/search?q=test'), 'google.com');
  assert.equal(extractDomain('news.ycombinator.com'), 'news.ycombinator.com');
});

test('generateQuickCode generates a 6 digit formatted code', () => {
  const code = generateQuickCode('https://news.ycombinator.com');
  assert.match(code, /^\d{3}\s\d{3}$/);
});

test('verifyPin checks pin correctly', () => {
  assert.equal(verifyPin('123456', '123456'), true);
  assert.equal(verifyPin('000000', '123456'), false);
  assert.equal(verifyPin('any', null), true);
});

test('filterAndSortLinks filters by category', () => {
  const filtered = filterAndSortLinks(dummyLinks, {
    categorySlug: 'entertainment',
    searchQuery: '',
    sortOption: 'recent',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].title, 'YouTube Hub');
});

test('filterAndSortLinks filters by starred', () => {
  const starred = filterAndSortLinks(dummyLinks, {
    categorySlug: 'all',
    searchQuery: '',
    sortOption: 'recent',
    starredOnly: true,
  });
  assert.equal(starred.length, 2);
});

test('filterAndSortLinks searches query in title, url, tags, description', () => {
  const searchResults = filterAndSortLinks(dummyLinks, {
    categorySlug: 'all',
    searchQuery: 'music',
    sortOption: 'recent',
  });
  assert.equal(searchResults.length, 1);
  assert.equal(searchResults[0].id, '2');
});

test('filterAndSortLinks sorts by visits', () => {
  const sorted = filterAndSortLinks(dummyLinks, {
    categorySlug: 'all',
    searchQuery: '',
    sortOption: 'visits',
  });
  assert.equal(sorted[0].id, '2'); // 50 visits
  assert.equal(sorted[1].id, '3'); // 30 visits
  assert.equal(sorted[2].id, '1'); // 10 visits
});

test('export and parse Netscape HTML bookmarks round-trip', () => {
  const html = exportLinksToHtmlBookmarks(dummyLinks);
  assert.ok(html.includes('NETSCAPE-Bookmark-file-1'));
  const parsed = parseHtmlBookmarks(html);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].url, 'https://news.ycombinator.com');
});

test('encodeCategorySharePayload and decodeCategoryShareInput round-trip via shareUrl and qrPayload', async () => {
  const {
    encodeCategorySharePayload,
    decodeCategoryShareInput,
    extractServerShareToken,
  } = await import('./categoryShare.ts');
  const { shareUrl, qrPayload, shareCode } = encodeCategorySharePayload(
    { name: 'AI Tools', slug: 'ai', icon: 'cpu', color: '#ff9000' },
    dummyLinks
  );
  assert.ok(shareUrl.includes('?share='));
  assert.match(shareCode, /^LH-\d{3}-\d{3}$/);
  assert.equal(extractServerShareToken(shareCode), shareCode);
  assert.equal(extractServerShareToken(`https://example.com/?share=${shareCode}`), shareCode);
  assert.equal(extractServerShareToken(qrPayload), null);

  const fromUrl = decodeCategoryShareInput(shareUrl);
  assert.ok(fromUrl);
  assert.equal(fromUrl.categoryName, 'AI Tools');
  assert.equal(fromUrl.links.length, 3);

  const fromToken = decodeCategoryShareInput(qrPayload);
  assert.ok(fromToken);
  assert.equal(fromToken.shortCode, shareCode);
});

test('encodeCategoryForStorageAsync and verifyPrivateCategoryPinAsync store v2 wrapped vaults cleanly', async () => {
  const {
    encodeCategoryForStorageAsync,
    decodeCategoryFromStorage,
    verifyPrivateCategoryPinAsync,
  } = await import('./privateVaultCrypto.ts');

  const rawCat = {
    id: 'cat_secret',
    name: 'Secret Banking',
    slug: 'secret-banking',
    icon: 'lock',
    color: '#ff9000',
    description: 'Confidential financial portals',
    isPrivate: true,
    privatePin: '482910',
  };

  const encoded = await encodeCategoryForStorageAsync(rawCat, 'user_123');
  assert.ok(encoded.privateVaultMeta.startsWith('LHPRIV2:'));
  assert.equal(encoded.description, '[Encrypted Private Vault]');

  const decoded = decodeCategoryFromStorage(encoded, 'user_123');
  assert.equal(decoded.isPrivate, true);
  assert.equal(await verifyPrivateCategoryPinAsync('482910', decoded, 'user_123'), true);
  assert.equal(await verifyPrivateCategoryPinAsync('000000', decoded, 'user_123'), false);
});

test('encryptLinkForStorageAsync and decryptLinkInMemoryAsync use AES-256-GCM and mask until unlocked', async () => {
  const {
    encodeCategoryForStorageAsync,
    unlockAndStoreCategoryDek,
    encryptLinkForStorageAsync,
    decryptLinkInMemoryAsync,
    isLinkEncrypted,
  } = await import('./privateVaultCrypto.ts');

  const encodedPrivateCat = await encodeCategoryForStorageAsync(
    {
      id: 'cat_secret',
      name: 'Secret Banking',
      slug: 'secret-banking',
      icon: 'lock',
      color: '#ff9000',
      isPrivate: true,
      privatePin: '482910',
    },
    'user_123'
  );

  await unlockAndStoreCategoryDek('user_123', encodedPrivateCat, '482910');

  const privateLink: LinkItem = {
    id: 'priv_1',
    title: 'Swiss Vault Account',
    url: 'https://vault.example.ch/login',
    categorySlug: 'secret-banking',
    description: 'Private key recovery portal',
    tags: ['finance'],
    isFavorite: true,
    clickCount: 1,
    imageUrl: '',
    faviconUrl: '',
    createdAt: 5000,
    updatedAt: 5000,
  };

  const encrypted = (await encryptLinkForStorageAsync(
    privateLink,
    'user_123',
    encodedPrivateCat
  )) as LinkItem;
  assert.equal(isLinkEncrypted(encrypted), true);
  assert.ok(encrypted.title.startsWith('ENC2:'));
  assert.ok(encrypted.url.startsWith('https://encrypted.linkhub.vault/ENC2:'));
  assert.ok(encrypted.description.startsWith('ENC2:'));

  const lockedView = await decryptLinkInMemoryAsync(encrypted, 'user_123', encodedPrivateCat, false);
  assert.equal(lockedView.title, 'Encrypted Private Link');
  assert.equal(lockedView.url, 'https://encrypted.linkhub.vault');

  const unlockedView = await decryptLinkInMemoryAsync(encrypted, 'user_123', encodedPrivateCat, true);
  assert.equal(unlockedView.title, 'Swiss Vault Account');
  assert.equal(unlockedView.url, 'https://vault.example.ch/login');
  assert.equal(unlockedView.description, 'Private key recovery portal');
});

test('filterAndSortLinks excludes private category links from All Links and Favorites', () => {
  const mixedLinks: LinkItem[] = [
    ...dummyLinks,
    {
      id: '4',
      title: 'Private Crypto Seed',
      url: 'https://private.vault.io',
      categorySlug: 'secret-vault',
      description: 'Top secret link',
      tags: ['secret'],
      isFavorite: true,
      clickCount: 99,
      imageUrl: '',
      faviconUrl: '',
      createdAt: 6000,
      updatedAt: 6000,
      isEncrypted: true,
    },
  ];

  const allLinks = filterAndSortLinks(mixedLinks, {
    categorySlug: 'all',
    searchQuery: '',
    sortOption: 'recent',
    privateCategorySlugs: ['secret-vault'],
  });
  assert.equal(allLinks.length, 3);
  assert.equal(allLinks.some((l) => l.id === '4'), false);

  const starredLinks = filterAndSortLinks(mixedLinks, {
    categorySlug: 'starred',
    searchQuery: '',
    sortOption: 'recent',
    privateCategorySlugs: ['secret-vault'],
  });
  assert.equal(starredLinks.some((l) => l.id === '4'), false);

  const privateCategoryLinks = filterAndSortLinks(mixedLinks, {
    categorySlug: 'secret-vault',
    searchQuery: '',
    sortOption: 'recent',
    privateCategorySlugs: ['secret-vault'],
  });
  assert.equal(privateCategoryLinks.length, 1);
  assert.equal(privateCategoryLinks[0].id, '4');
});

test('formatCategoryName normalizes all-caps category names to standard case', async () => {
  const { formatCategoryName } = await import('./vaultLogic.ts');
  assert.equal(formatCategoryName('GAMING'), 'Gaming');
  assert.equal(formatCategoryName('SECRET VAULT'), 'Secret Vault');
  assert.equal(formatCategoryName('18+'), '18+');
});

test('getFaviconCandidates generates real site favicon fallback URLs and skips encrypted placeholders', async () => {
  const { getFaviconCandidates } = await import('./vaultLogic.ts');
  const githubIcons = getFaviconCandidates('https://github.com/torvalds/linux');
  assert.equal(githubIcons[0], 'https://www.google.com/s2/favicons?domain=github.com&sz=128');
  assert.equal(githubIcons[1], 'https://icons.duckduckgo.com/ip3/github.com.ico');
  assert.equal(githubIcons[2], 'https://github.com/favicon.ico');

  const withExplicit = getFaviconCandidates('https://figma.com', 'https://static.figma.com/app/icon/1/favicon.png');
  assert.equal(withExplicit[0], 'https://static.figma.com/app/icon/1/favicon.png');
  assert.equal(withExplicit[1], 'https://www.google.com/s2/favicons?domain=figma.com&sz=128');

  assert.deepEqual(getFaviconCandidates('https://encrypted.linkhub.vault'), []);
  assert.deepEqual(getFaviconCandidates('https://encrypted.linkhub.vault/ENC2:abc'), []);
});

test('getDomainMonogram and shouldSkipLowResFavicon handle clean fallbacks', async () => {
  const { getDomainMonogram, shouldSkipLowResFavicon } = await import('./vaultLogic.ts');
  assert.equal(getDomainMonogram('github.com'), 'G');
  assert.equal(getDomainMonogram('www.stripe.com'), 'S');
  assert.equal(getDomainMonogram('encrypted.linkhub.vault'), '');
  assert.equal(getDomainMonogram(''), '');

  assert.equal(
    shouldSkipLowResFavicon('https://www.google.com/s2/favicons?domain=example.com&sz=128', 16, true),
    true
  );
  assert.equal(
    shouldSkipLowResFavicon('https://www.google.com/s2/favicons?domain=example.com&sz=128', 128, true),
    false
  );
  assert.equal(
    shouldSkipLowResFavicon('https://www.google.com/s2/favicons?domain=example.com&sz=128', 16, false),
    false
  );
  assert.equal(
    shouldSkipLowResFavicon('https://icons.duckduckgo.com/ip3/example.com.ico', 16, true),
    false
  );
});

test('generateUniqueCategorySlug handles duplicates, reserved slugs, and non-ASCII names', async () => {
  const { generateUniqueCategorySlug } = await import('./vaultLogic.ts');
  assert.equal(generateUniqueCategorySlug('Research', ['study', 'development']), 'research');
  assert.equal(generateUniqueCategorySlug('Study', ['study', 'development']), 'study-2');
  assert.equal(generateUniqueCategorySlug('Study', ['study', 'study-2']), 'study-3');
  assert.equal(generateUniqueCategorySlug('All', ['study']), 'cat-all');
  assert.equal(generateUniqueCategorySlug('Starred', ['study']), 'cat-starred');
  assert.equal(generateUniqueCategorySlug('All', ['cat-all']), 'cat-all-2');
  assert.equal(generateUniqueCategorySlug('C++', ['c']), 'c-2');
  assert.equal(generateUniqueCategorySlug('✨', []), 'category');
  assert.equal(generateUniqueCategorySlug('✨', ['category']), 'category-2');
});

test('mergeCategoriesWithPendingLocal preserves in-flight optimistic categories until reflected on server', async () => {
  const { mergeCategoriesWithPendingLocal } = await import('./vaultLogic.ts');
  const defaults = [
    { id: 'study', name: 'Study', slug: 'study', color: '#3b82f6', icon: 'graduation-cap', description: '', isDefault: true, order: 0, createdAt: 1 },
  ];
  const optimisticNew = {
    id: 'cat-pending-1',
    userId: 'u1',
    name: 'Research',
    slug: 'research',
    color: '#ff9000',
    icon: 'compass',
    description: '',
    isDefault: false,
    order: 1,
    createdAt: 10000,
  };

  // Server snapshot arrives before optimistic category is committed
  const { mergedCategories, missingDefaults } = mergeCategoriesWithPendingLocal({
    prevCategories: [defaults[0], optimisticNew],
    fetchedCategories: [defaults[0]],
    defaultCategories: defaults,
    uid: 'u1',
    pendingIds: new Set(['cat-pending-1']),
    deletedIds: new Set(),
    nowMs: 12000,
  });

  assert.equal(missingDefaults.length, 0);
  assert.equal(mergedCategories.some((c) => c.id === 'cat-pending-1'), true);
  assert.equal(mergedCategories.length, 2);

  // Deleted categories are excluded even if still in prev or server snapshot
  const afterDelete = mergeCategoriesWithPendingLocal({
    prevCategories: mergedCategories,
    fetchedCategories: [defaults[0], optimisticNew],
    defaultCategories: defaults,
    uid: 'u1',
    pendingIds: new Set(),
    deletedIds: new Set(['cat-pending-1']),
    allowSeedDefaults: false,
    nowMs: 13000,
  });
  assert.equal(afterDelete.mergedCategories.some((c) => c.id === 'cat-pending-1'), false);

  // Deleted default categories NEVER resurrect once user has other categories
  const afterDefaultDelete = mergeCategoriesWithPendingLocal({
    prevCategories: [optimisticNew],
    fetchedCategories: [optimisticNew],
    defaultCategories: defaults,
    uid: 'u1',
    pendingIds: new Set(),
    deletedIds: new Set(),
    allowSeedDefaults: false,
    nowMs: 14000,
  });
  assert.equal(afterDefaultDelete.missingDefaults.length, 0);
  assert.equal(afterDefaultDelete.mergedCategories.some((c) => c.id === 'study'), false);

  // Brand-new empty vault receives starter defaults when allowSeedDefaults is true
  const freshVault = mergeCategoriesWithPendingLocal({
    prevCategories: [],
    fetchedCategories: [],
    defaultCategories: defaults,
    uid: 'u1',
    pendingIds: new Set(),
    deletedIds: new Set(),
    allowSeedDefaults: true,
    nowMs: 14000,
  });
  assert.equal(freshVault.missingDefaults.length, 1);
  assert.equal(freshVault.mergedCategories[0].id, 'study');
});

test('validateBookmarkImageUrl validates optional image URLs and blocks unsafe schemes', async () => {
  const { validateBookmarkImageUrl } = await import('./thumbnailUtils.ts');

  assert.deepEqual(validateBookmarkImageUrl(''), { valid: true, normalized: '', error: '' });
  assert.deepEqual(validateBookmarkImageUrl('   '), { valid: true, normalized: '', error: '' });

  const httpsValid = validateBookmarkImageUrl('https://images.unsplash.com/photo-123?auto=format&fit=crop&w=1200');
  assert.equal(httpsValid.valid, true);
  assert.equal(httpsValid.normalized, 'https://images.unsplash.com/photo-123?auto=format&fit=crop&w=1200');

  const bareHost = validateBookmarkImageUrl('cdn.example.com/banner.webp');
  assert.equal(bareHost.valid, true);
  assert.equal(bareHost.normalized, 'https://cdn.example.com/banner.webp');

  const localDev = validateBookmarkImageUrl('http://localhost:3000/assets/aistudio/image_d0822882.png');
  assert.equal(localDev.valid, true);

  assert.equal(validateBookmarkImageUrl('javascript:alert(1)').valid, false);
  assert.equal(validateBookmarkImageUrl('data:image/png;base64,iVBOR').valid, false);
  assert.equal(validateBookmarkImageUrl('blob:https://example.com/123').valid, false);
  assert.equal(validateBookmarkImageUrl('not-a-valid-url').valid, false);
  assert.equal(validateBookmarkImageUrl(`https://example.com/${'a'.repeat(2050)}.jpg`).valid, false);
});

test('normalizeImagePosition and resolveImageObjectPositionClass map focal points safely', async () => {
  const { normalizeImagePosition, resolveImageObjectPositionClass } = await import('./thumbnailUtils.ts');

  assert.equal(normalizeImagePosition(undefined), 'center');
  assert.equal(normalizeImagePosition('invalid'), 'center');
  assert.equal(normalizeImagePosition('TOP'), 'top');
  assert.equal(normalizeImagePosition('bottom'), 'bottom');
  assert.equal(normalizeImagePosition('left'), 'left');
  assert.equal(normalizeImagePosition('right'), 'right');

  assert.equal(resolveImageObjectPositionClass('top'), 'object-top');
  assert.equal(resolveImageObjectPositionClass('bottom'), 'object-bottom');
  assert.equal(resolveImageObjectPositionClass('left'), 'object-left');
  assert.equal(resolveImageObjectPositionClass('right'), 'object-right');
  assert.equal(resolveImageObjectPositionClass(undefined), 'object-center');
});

test('encryptLinkForStorageAsync and decryptLinkInMemoryAsync protect and restore imageUrl in private categories', async () => {
  const {
    encodeCategoryForStorageAsync,
    unlockAndStoreCategoryDek,
    encryptLinkForStorageAsync,
    decryptLinkInMemoryAsync,
  } = await import('./privateVaultCrypto.ts');

  const encodedPrivateCat = await encodeCategoryForStorageAsync(
    {
      id: 'cat_img_priv',
      name: 'Private Media',
      slug: 'private-media',
      icon: 'lock',
      color: '#ff9000',
      isPrivate: true,
      privatePin: '135790',
    },
    'user_img_1'
  );

  await unlockAndStoreCategoryDek('user_img_1', encodedPrivateCat, '135790');

  const linkWithImage: LinkItem = {
    id: 'priv_img_1',
    title: 'Private Design Spec',
    url: 'https://internal.design.example/spec',
    categorySlug: 'private-media',
    description: 'Confidential mockup cover',
    tags: ['design'],
    isFavorite: false,
    clickCount: 0,
    imageUrl: 'https://cdn.internal.design.example/cover.png',
    imagePosition: 'top',
    faviconUrl: '',
    createdAt: 5500,
    updatedAt: 5500,
  };

  const encrypted = (await encryptLinkForStorageAsync(
    linkWithImage,
    'user_img_1',
    encodedPrivateCat
  )) as LinkItem;

  assert.ok(encrypted.imageUrl.startsWith('https://encrypted.linkhub.vault/ENC2:'));

  const maskedLocked = await decryptLinkInMemoryAsync(
    encrypted,
    'user_img_1',
    encodedPrivateCat,
    false
  );
  assert.equal(maskedLocked.imageUrl, '');

  const decryptedUnlocked = await decryptLinkInMemoryAsync(
    encrypted,
    'user_img_1',
    encodedPrivateCat,
    true
  );
  assert.equal(decryptedUnlocked.imageUrl, 'https://cdn.internal.design.example/cover.png');
  assert.equal(decryptedUnlocked.imagePosition, 'top');
});

test('getActiveSidebarTabKey resolves mutually exclusive active nav/category keys', async () => {
  const { getActiveSidebarTabKey, computeSidebarIndicatorGeometry } = await import(
    './sidebarResize.ts'
  );

  assert.equal(
    getActiveSidebarTabKey({
      isSettingsOpen: true,
      activeCategory: 'all',
      activeNavSection: 'dashboard',
    }),
    null
  );

  assert.equal(
    getActiveSidebarTabKey({
      isSettingsOpen: false,
      activeCategory: 'all',
      activeNavSection: 'dashboard',
    }),
    'nav:dashboard'
  );

  assert.equal(
    getActiveSidebarTabKey({
      isSettingsOpen: false,
      activeCategory: 'all',
      activeNavSection: 'all',
    }),
    'nav:all'
  );

  assert.equal(
    getActiveSidebarTabKey({
      isSettingsOpen: false,
      activeCategory: 'starred',
      activeNavSection: 'dashboard',
    }),
    'nav:starred'
  );

  // Category selection supersedes primary nav section so border slides onto the category row
  assert.equal(
    getActiveSidebarTabKey({
      isSettingsOpen: false,
      activeCategory: 'development',
      activeNavSection: 'dashboard',
    }),
    'cat:development'
  );

  const visibleGeom = computeSidebarIndicatorGeometry({
    regionRect: { top: 80, left: 12, width: 228, height: 600, bottom: 680 },
    targetRect: { top: 280, left: 24, width: 204, height: 34, bottom: 314 },
    scrollRect: { top: 260, left: 24, width: 204, height: 300, bottom: 560 },
    isInsideScrollContainer: true,
  });
  assert.equal(visibleGeom.visible, true);
  assert.equal(visibleGeom.top, 200);
  assert.equal(visibleGeom.left, 12);
  assert.equal(visibleGeom.clipPath, 'none');

  const scrolledOutGeom = computeSidebarIndicatorGeometry({
    regionRect: { top: 80, left: 12, width: 228, height: 600, bottom: 680 },
    targetRect: { top: 210, left: 24, width: 204, height: 34, bottom: 244 },
    scrollRect: { top: 260, left: 24, width: 204, height: 300, bottom: 560 },
    isInsideScrollContainer: true,
  });
  assert.equal(scrolledOutGeom.visible, false);
});

test('computeNotificationFeed, markRead, dismissNotification, and clearAll manage unread dot and dismissal cleanly', async () => {
  const {
    EMPTY_NOTIFICATION_STATE,
    computeNotificationFeed,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    clearAllNotifications,
  } = await import('./notificationState.ts');

  const now = 1_700_000_000_000;
  const mockLinks = [
    {
      id: 'l1',
      title: 'Link 1',
      url: 'https://example.com/1',
      categorySlug: 'study',
      createdAt: now - 1000 * 60 * 30, // 30m ago
      clickCount: 0,
      tags: [],
    },
    {
      id: 'l2',
      title: 'Link 2',
      url: 'https://example.com/2',
      categorySlug: 'study',
      createdAt: now - 1000 * 60 * 90, // 1.5h ago
      clickCount: 0,
      tags: [],
    },
    {
      id: 'l3',
      title: 'Link 3',
      url: 'https://example.com/3',
      categorySlug: 'study',
      createdAt: now - 1000 * 60 * 60 * 5, // 5h ago
      clickCount: 0,
      tags: [],
    },
  ];

  // 1. Initial computation: all 3 items within 48h are unread
  const feed1 = computeNotificationFeed(mockLinks as any, EMPTY_NOTIFICATION_STATE, now, 48);
  assert.equal(feed1.items.length, 3);
  assert.equal(feed1.unreadCount, 3);

  // 2. Mark l1 read: unreadCount becomes 2, all 3 items remain visible
  const stateRead1 = markNotificationRead(EMPTY_NOTIFICATION_STATE, 'l1');
  const feed2 = computeNotificationFeed(mockLinks as any, stateRead1, now, 48);
  assert.equal(feed2.items.length, 3);
  assert.equal(feed2.unreadCount, 2);
  assert.equal(feed2.readSet.has('l1'), true);

  // 3. Mark all read: unreadCount becomes 0 (red mark disappears)
  const stateAllRead = markAllNotificationsRead(stateRead1, ['l1', 'l2', 'l3']);
  const feed3 = computeNotificationFeed(mockLinks as any, stateAllRead, now, 48);
  assert.equal(feed3.items.length, 3);
  assert.equal(feed3.unreadCount, 0);

  // 4. Dismiss l2: removes item from feed
  const stateDismissed = dismissNotification(EMPTY_NOTIFICATION_STATE, 'l2');
  const feed4 = computeNotificationFeed(mockLinks as any, stateDismissed, now, 48);
  assert.equal(feed4.items.length, 2);
  assert.equal(feed4.items.some((i) => i.id === 'l2'), false);
  assert.equal(feed4.unreadCount, 2); // l1 & l3 unread

  // 5. Clear all: items list becomes empty and unreadCount becomes 0 (no red mark)
  const stateCleared = clearAllNotifications(EMPTY_NOTIFICATION_STATE, ['l1', 'l2', 'l3']);
  const feed5 = computeNotificationFeed(mockLinks as any, stateCleared, now, 48);
  assert.equal(feed5.items.length, 0);
  assert.equal(feed5.unreadCount, 0);
});

