import { Category, LinkItem } from '../types.ts';

const RECENT_SEARCHES_STORAGE_KEY = 'linkhub_mobile_recent_searches_v1';
const MAX_RECENT_SEARCHES = 6;
const HOUR_MS = 60 * 60 * 1000;
const CLOCK_SKEW_TOLERANCE_MS = 5 * 60 * 1000;

/**
 * Formats a bookmark timestamp into compact relative Android-style labels
 * matching the LinkHub mobile reference ("Today", "Yesterday", "1d ago", "2d ago").
 */
export function formatMobileRelativeDate(timestamp: number, now: number = Date.now()): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return 'Today';
  const diffMs = Math.max(0, now - timestamp);
  const diffHours = diffMs / HOUR_MS;
  if (diffHours < 24) return 'Today';
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return `${Math.floor(diffMonths / 12)}y ago`;
}

/**
 * Formats a recent timestamp (within a few hours) into crisp notification labels
 * such as "Just now", "12m ago", or "2h ago".
 */
export function formatMobileRecentTime(timestamp: number, now: number = Date.now()): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return 'Just now';
  const diffMs = Math.max(0, now - timestamp);
  const diffMinutes = Math.floor(diffMs / (60 * 1000));
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  const remMinutes = diffMinutes % 60;
  if (diffHours < 24) {
    return remMinutes > 0 && diffHours < 3 ? `${diffHours}h ${remMinutes}m ago` : `${diffHours}h ago`;
  }
  return formatMobileRelativeDate(timestamp, now);
}

/**
 * Returns ONLY links added within the specified recent hour window (default: 3 hours),
 * sorted newest first. Links older than the window (e.g., 1d or 2d ago) are excluded.
 */
export function filterLinksAddedWithinHours(
  links: LinkItem[],
  hours: number = 3,
  now: number = Date.now()
): LinkItem[] {
  const windowMs = Math.max(0, hours) * HOUR_MS;
  return links
    .filter((link) => {
      if (!Number.isFinite(link.createdAt) || link.createdAt <= 0) return false;
      const ageMs = now - link.createdAt;
      return ageMs >= -CLOCK_SKEW_TOLERANCE_MS && ageMs <= windowMs;
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Computes a scalable, compact subset of categories for mobile home view.
 * When more than `maxCollapsed + 1` categories exist and not expanded, shows
 * `maxCollapsed` categories (ensuring any active category stays visible) so
 * the remaining grid slot can cleanly display a "+N More" toggle with zero wasted space.
 */
export function getMobileVisibleCategories(
  categories: Category[],
  activeCategory: string,
  expanded: boolean,
  maxCollapsed: number = 3
): { visible: Category[]; hiddenCount: number; canExpand: boolean } {
  const canExpand = categories.length > maxCollapsed + 1;
  if (!canExpand || expanded) {
    return {
      visible: categories,
      hiddenCount: 0,
      canExpand,
    };
  }

  const base = categories.slice(0, maxCollapsed);
  const activeInBase = base.some((c) => c.slug === activeCategory);
  if (!activeInBase && activeCategory && activeCategory !== 'all' && activeCategory !== 'starred') {
    const activeCat = categories.find((c) => c.slug === activeCategory);
    if (activeCat) {
      const promoted = [...base.slice(0, Math.max(0, maxCollapsed - 1)), activeCat];
      return {
        visible: promoted,
        hiddenCount: Math.max(0, categories.length - promoted.length),
        canExpand: true,
      };
    }
  }

  return {
    visible: base,
    hiddenCount: Math.max(0, categories.length - base.length),
    canExpand: true,
  };
}

/**
 * Pure helper to push a search query onto the front of recent searches,
 * deduplicating case-insensitively and capping length.
 */
export function pushRecentSearch(
  existing: string[],
  rawQuery: string,
  maxItems: number = MAX_RECENT_SEARCHES
): string[] {
  const cleaned = rawQuery.trim();
  if (!cleaned) return existing;
  const lower = cleaned.toLowerCase();
  const deduped = existing.filter((item) => item.trim().toLowerCase() !== lower);
  return [cleaned, ...deduped].slice(0, Math.max(1, maxItems));
}

export function loadMobileRecentSearches(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function saveMobileRecentSearches(items: string[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      RECENT_SEARCHES_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_RECENT_SEARCHES))
    );
  } catch {
    // Ignore storage quota / private mode failures
  }
}

/**
 * Pure live-search filter for the dedicated Mobile Search screen.
 * Combines text query, optional category slug, and optional tag filter.
 */
export function filterMobileSearchLinks(
  links: LinkItem[],
  query: string,
  categorySlug: string = 'all',
  tag: string | null = null
): LinkItem[] {
  const q = query.trim().toLowerCase();
  const normalizedTag = tag ? tag.trim().toLowerCase() : null;

  return links.filter((link) => {
    if (categorySlug === 'starred') {
      if (!link.isFavorite) return false;
    } else if (categorySlug && categorySlug !== 'all') {
      if (link.categorySlug !== categorySlug) return false;
    }

    if (normalizedTag) {
      const hasTag = (link.tags || []).some(
        (t) => t.trim().toLowerCase() === normalizedTag
      );
      if (!hasTag) return false;
    }

    if (!q) return true;
    const cleanQ = q.startsWith('#') ? q.slice(1) : q;
    return (
      link.title.toLowerCase().includes(q) ||
      link.url.toLowerCase().includes(q) ||
      (link.description || '').toLowerCase().includes(q) ||
      (link.tags || []).some((t) => t.toLowerCase().includes(cleanQ))
    );
  });
}

/**
 * Extracts the top unique tags sorted by usage frequency across the user's links.
 */
export function extractPopularTags(links: LinkItem[], limit: number = 12): string[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const link of links) {
    for (const rawTag of link.tags || []) {
      const cleaned = rawTag.trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      const prev = counts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(key, { label: cleaned, count: 1 });
      }
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, Math.max(0, limit))
    .map((entry) => entry.label);
}
