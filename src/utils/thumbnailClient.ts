import { auth, getSecurityHeaders } from '../firebase.ts';
import { getDirectPlatformThumbnail } from './thumbnailUtils.ts';

const resolvedThumbnailCache = new Map<string, string>();
const inFlightRequests = new Map<string, Promise<string>>();

/**
 * Resolves a bookmark's preview thumbnail URL using:
 * 1. Instant direct platform URLs (YouTube, GitHub repos)
 * 2. Session cache
 * 3. Authenticated backend `/api/links/thumbnail` SSRF-hardened OpenGraph extractor
 *
 * Returns an empty string if none is found or if the user isn't authenticated to Firebase.
 * Callers MUST NOT invoke this for private/encrypted category links.
 */
export async function resolveBookmarkThumbnail(rawUrl: string): Promise<string> {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';

  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  // 1. Instant zero-latency platform preview
  const direct = getDirectPlatformThumbnail(normalized);
  if (direct) {
    resolvedThumbnailCache.set(normalized, direct);
    return direct;
  }

  // 2. Session cache hit
  if (resolvedThumbnailCache.has(normalized)) {
    return resolvedThumbnailCache.get(normalized) || '';
  }

  // 3. Only call authenticated backend route when a real Firebase user session is active
  if (!auth.currentUser) {
    return '';
  }

  // 4. Deduplicate concurrent fetches for the same URL
  const existing = inFlightRequests.get(normalized);
  if (existing) return existing;

  const fetchPromise = (async () => {
    try {
      const headers = await getSecurityHeaders();
      const response = await fetch('/api/links/thumbnail', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({ url: normalized }),
      });

      if (!response.ok) {
        resolvedThumbnailCache.set(normalized, '');
        return '';
      }

      const data = await response.json().catch(() => ({}));
      const found = typeof data?.imageUrl === 'string' ? data.imageUrl.trim() : '';
      resolvedThumbnailCache.set(normalized, found);
      return found;
    } catch {
      resolvedThumbnailCache.set(normalized, '');
      return '';
    } finally {
      inFlightRequests.delete(normalized);
    }
  })();

  inFlightRequests.set(normalized, fetchPromise);
  return fetchPromise;
}

export function getCachedBookmarkThumbnail(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return resolvedThumbnailCache.get(normalized) || '';
}
