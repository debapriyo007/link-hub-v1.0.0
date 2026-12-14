/**
 * Pure Thumbnail Extraction, Platform Resolution & Adaptive Card Framing Utilities
 * Shared across frontend cards, modal auto-fetch, and SSRF-hardened backend routes.
 */

import type { ImageFocalPosition } from '../types.ts';

export type ThumbnailLayoutMode = 'invalid' | 'portrait-right' | 'landscape-bleed' | 'wide-bleed';

export interface ThumbnailFraming {
  usable: boolean;
  layout: ThumbnailLayoutMode;
  aspectRatio: number;
  containerClass: string;
  imgClass: string;
  gradientOverlay: string;
}

export const IMAGE_POSITION_OPTIONS: { value: ImageFocalPosition; label: string }[] = [
  { value: 'center', label: 'Center' },
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];

const VALID_IMAGE_POSITIONS = new Set<ImageFocalPosition>([
  'center',
  'top',
  'bottom',
  'left',
  'right',
]);

export function normalizeImagePosition(pos?: string | null): ImageFocalPosition {
  if (typeof pos === 'string') {
    const clean = pos.trim().toLowerCase() as ImageFocalPosition;
    if (VALID_IMAGE_POSITIONS.has(clean)) {
      return clean;
    }
  }
  return 'center';
}

export function resolveImageObjectPositionClass(pos?: string | null): string {
  switch (normalizeImagePosition(pos)) {
    case 'top':
      return 'object-top';
    case 'bottom':
      return 'object-bottom';
    case 'left':
      return 'object-left';
    case 'right':
      return 'object-right';
    default:
      return 'object-center';
  }
}

export function validateBookmarkImageUrl(raw: string): {
  valid: boolean;
  normalized: string;
  error: string;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { valid: true, normalized: '', error: '' };
  }
  if (/^(javascript|data|vbscript|file|blob):/i.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      error: 'Only public HTTP or HTTPS image URLs are allowed.',
    };
  }
  if (trimmed.length > 2048) {
    return {
      valid: false,
      normalized: '',
      error: 'Image URL is too long (maximum 2,048 characters).',
    };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(candidate)) {
      candidate = `http://${candidate}`;
    } else {
      candidate = `https://${candidate}`;
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalized: '',
        error: 'Only HTTP or HTTPS image URLs are supported.',
      };
    }
    const host = parsed.hostname.toLowerCase();
    if (!host || (!host.includes('.') && host !== 'localhost')) {
      return {
        valid: false,
        normalized: '',
        error: 'Enter a valid image URL (e.g. https://example.com/cover.jpg).',
      };
    }
    const serialized = parsed.toString();
    if (serialized.length > 2048) {
      return {
        valid: false,
        normalized: '',
        error: 'Image URL is too long (maximum 2,048 characters).',
      };
    }
    return { valid: true, normalized: serialized, error: '' };
  } catch {
    return {
      valid: false,
      normalized: '',
      error: 'Enter a valid image URL (e.g. https://example.com/cover.jpg).',
    };
  }
}

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function sanitizeThumbnailHttpUrl(raw: string, baseUrl?: string): string {
  const cleaned = decodeBasicHtmlEntities(raw || '').trim();
  if (!cleaned || cleaned.length > 2048) return '';
  if (/^(javascript|data|vbscript|file):/i.test(cleaned)) return '';
  try {
    const resolved = baseUrl ? new URL(cleaned, baseUrl) : new URL(cleaned);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return '';
    }
    return resolved.toString();
  } catch {
    return '';
  }
}

/**
 * Extracts the highest-priority preview thumbnail URL from page HTML (`og:image`, `twitter:image`, `image_src`).
 */
export function extractThumbnailFromHtml(html: string, baseUrl: string): string {
  if (!html || typeof html !== 'string') return '';

  const patterns: RegExp[] = [
    // og:image:secure_url
    /<meta[^>]+(?:property|name)=["']og:image:secure_url["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image:secure_url["']/i,
    // og:image
    /<meta[^>]+(?:property|name)=["']og:image(?::url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image(?::url)?["']/i,
    // twitter:image
    /<meta[^>]+(?:property|name)=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']twitter:image(?::src)?["']/i,
    // link rel="image_src"
    /<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']image_src["']/i,
  ];

  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) {
      const safe = sanitizeThumbnailHttpUrl(match[1], baseUrl);
      if (safe) return safe;
    }
  }

  return '';
}

/**
 * Resolves instant, zero-latency high-resolution thumbnails for well-known platforms (YouTube, GitHub repos).
 */
export function getDirectPlatformThumbnail(rawUrl: string): string {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    // YouTube video URLs -> crisp hqdefault/maxres thumbnail
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const videoId =
        parsed.searchParams.get('v') ||
        parsed.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/)?.[1] ||
        '';
      if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
        return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      }
    }
    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
      if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
        return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      }
    }

    // GitHub repository pages -> official dynamic OpenGraph social preview card
    if (host === 'github.com') {
      const segments = parsed.pathname.split('/').filter(Boolean);
      const reserved = new Set([
        'features',
        'enterprise',
        'topics',
        'collections',
        'trending',
        'events',
        'sponsors',
        'pricing',
        'login',
        'signup',
        'settings',
        'notifications',
        'explore',
        'marketplace',
      ]);
      if (segments.length >= 2 && !reserved.has(segments[0].toLowerCase())) {
        return `https://opengraph.githubassets.com/1/${encodeURIComponent(segments[0])}/${encodeURIComponent(segments[1])}`;
      }
    }

    return '';
  } catch {
    return '';
  }
}

/**
 * Builds an ordered list of safe thumbnail URL candidates for a bookmark card.
 * Includes user/fetched `og:image`, direct platform preview, and a clean live webpage preview fallback.
 */
export function getThumbnailCandidates(
  rawUrl: string,
  storedImageUrl?: string,
  resolvedOgImageUrl?: string
): string[] {
  const candidates: string[] = [];

  const pushUnique = (candidate?: string) => {
    const safe = sanitizeThumbnailHttpUrl(candidate || '');
    if (safe && !candidates.includes(safe)) {
      candidates.push(safe);
    }
  };

  // 1. Explicitly stored / saved thumbnail image (from DB or manual URL)
  pushUnique(storedImageUrl);

  // 2. Dynamically resolved og:image / twitter:image from backend fetcher
  pushUnique(resolvedOgImageUrl);

  // 3. Direct platform thumbnail (YouTube videos, GitHub repos)
  const normalizedTarget = sanitizeThumbnailHttpUrl(
    /^https?:\/\//i.test(rawUrl || '') ? rawUrl : `https://${rawUrl || ''}`
  );
  if (normalizedTarget) {
    pushUnique(getDirectPlatformThumbnail(normalizedTarget));

    // 4. Clean webpage screenshot thumbnail fallback resized for card preview
    pushUnique(`https://image.thum.io/get/width/720/crop/450/noanimate/${normalizedTarget}`);
  }

  return candidates;
}

/**
 * Computes the optimal framing, sizing, and gradient blend mask for a thumbnail image
 * based on its actual natural dimensions (`naturalWidth` x `naturalHeight`).
 */
export function classifyThumbnailFraming(
  naturalWidth: number,
  naturalHeight: number
): ThumbnailFraming {
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    naturalWidth < 80 ||
    naturalHeight < 80
  ) {
    return {
      usable: false,
      layout: 'invalid',
      aspectRatio: 0,
      containerClass: '',
      imgClass: '',
      gradientOverlay: '',
    };
  }

  const ratio = naturalWidth / naturalHeight;

  // Portrait or near-square photos/character artwork (e.g. anime poster, book cover, avatar art)
  if (ratio <= 1.15) {
    return {
      usable: true,
      layout: 'portrait-right',
      aspectRatio: ratio,
      containerClass: 'right-0 top-0 bottom-0 w-[46%] sm:w-[44%]',
      imgClass: 'w-full h-full object-cover object-top brightness-[0.94] contrast-[1.03]',
      gradientOverlay:
        'linear-gradient(90deg, #131116 0%, #131116 54%, rgba(19, 17, 22, 0.92) 63%, rgba(19, 17, 22, 0.36) 78%, rgba(19, 17, 22, 0.08) 100%)',
    };
  }

  // Standard landscape photos, OpenGraph cards (1.91:1), YouTube (16:9), webpage previews
  if (ratio <= 2.15) {
    return {
      usable: true,
      layout: 'landscape-bleed',
      aspectRatio: ratio,
      containerClass: 'right-0 top-0 bottom-0 w-[60%] sm:w-[58%]',
      imgClass: 'w-full h-full object-cover object-center brightness-[0.88] contrast-[1.04]',
      gradientOverlay:
        'linear-gradient(90deg, #131116 0%, #131116 46%, rgba(19, 17, 22, 0.92) 58%, rgba(19, 17, 22, 0.48) 76%, rgba(19, 17, 22, 0.16) 100%)',
    };
  }

  // Ultra-wide banners
  return {
    usable: true,
    layout: 'wide-bleed',
    aspectRatio: ratio,
    containerClass: 'inset-0',
    imgClass: 'w-full h-full object-cover object-right brightness-[0.88] contrast-[1.04]',
    gradientOverlay:
      'linear-gradient(90deg, #131116 0%, #131116 44%, rgba(19, 17, 22, 0.9) 58%, rgba(19, 17, 22, 0.46) 76%, rgba(19, 17, 22, 0.16) 100%)',
  };
}
