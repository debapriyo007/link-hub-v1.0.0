export const SIDEBAR_COMPACT_WIDTH = 68;
export const SIDEBAR_MIN_EXPANDED_WIDTH = 200;
export const SIDEBAR_DEFAULT_WIDTH = 252;
export const SIDEBAR_MAX_WIDTH = 320;
export const SIDEBAR_SHRINK_THRESHOLD = 148;

export interface SidebarDragResult {
  width: number;
  isShrunk: boolean;
}

/**
 * Computes the next sidebar width and shrunk state while dragging the right edge.
 * Dragging left past the threshold snaps cleanly into the compact icon rail.
 * Dragging right expands continuously up to SIDEBAR_MAX_WIDTH.
 */
export function computeSidebarDragState(
  pointerClientX: number,
  sidebarLeftX: number,
  wasShrunk: boolean
): SidebarDragResult {
  const rawWidth = Math.round(pointerClientX - sidebarLeftX);

  if (rawWidth < SIDEBAR_SHRINK_THRESHOLD) {
    return {
      width: SIDEBAR_COMPACT_WIDTH,
      isShrunk: true,
    };
  }

  // If starting from shrunk, require dragging slightly past threshold before snapping open
  if (wasShrunk && rawWidth < SIDEBAR_SHRINK_THRESHOLD + 12) {
    return {
      width: SIDEBAR_COMPACT_WIDTH,
      isShrunk: true,
    };
  }

  const clamped = Math.max(
    SIDEBAR_MIN_EXPANDED_WIDTH,
    Math.min(SIDEBAR_MAX_WIDTH, rawWidth)
  );

  return {
    width: clamped,
    isShrunk: false,
  };
}

/**
 * Clamps a persisted or restored expanded sidebar width into valid bounds.
 */
export function clampSidebarExpandedWidth(value: unknown): number {
  if (value === null || value === undefined || value === '') {
    return SIDEBAR_DEFAULT_WIDTH;
  }
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return SIDEBAR_DEFAULT_WIDTH;
  return Math.max(
    SIDEBAR_MIN_EXPANDED_WIDTH,
    Math.min(SIDEBAR_MAX_WIDTH, Math.round(parsed))
  );
}

/**
 * Produces a concise, readable display label for a bookmark inside the
 * collapsible left sidebar so long page titles never clip awkwardly.
 */
export function formatShortSidebarLinkLabel(title: string, domain: string): string {
  const cleanDomain = (domain || '').replace(/^www\./i, '').trim();
  const domainParts = cleanDomain.split('.').filter(Boolean);
  const domainStem =
    domainParts.length >= 2
      ? domainParts[domainParts.length - 2].toLowerCase()
      : (domainParts[0] || '').toLowerCase();

  const rawTitle = (title || '').trim();
  if (!rawTitle) {
    return cleanDomain || 'Bookmark';
  }

  // Strip common verbose separators and generic suffixes
  const primarySegment = rawTitle
    .split(/\s+(?:[|–—\-:&]|official)\b/i)[0]
    .replace(/\s+(?:portal|resource|resources|platform|engine|digest|channels|lectures|reference|financial|api|documentation|docs|enterprise|studio|tracking)$/i, '')
    .trim();

  const candidate = primarySegment || rawTitle;
  const words = candidate.split(/\s+/).filter(Boolean);

  // If the first word matches the site's brand stem (e.g. GitHub, YouTube, Stripe, Linear, Wallpaperflare)
  if (
    words.length > 1 &&
    domainStem.length >= 3 &&
    words[0].toLowerCase().replace(/[^a-z0-9]/g, '') === domainStem
  ) {
    return words[0];
  }

  if (candidate.length <= 16) {
    return candidate;
  }

  // Keep up to the first 2 words if they fit comfortably, otherwise the first word
  if (words.length >= 2) {
    const twoWords = `${words[0]} ${words[1]}`;
    if (twoWords.length <= 16) {
      return twoWords;
    }
  }

  const firstWord = words[0] || candidate;
  return firstWord.length <= 16 ? firstWord : `${firstWord.slice(0, 15)}…`;
}

