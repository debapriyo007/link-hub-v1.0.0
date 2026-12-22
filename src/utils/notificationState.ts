import { LinkItem } from '../types.ts';
import { filterLinksAddedWithinHours } from './mobileHelpers.ts';

export interface NotificationFeedState {
  readIds: string[];
  clearedIds: string[];
}

export const EMPTY_NOTIFICATION_STATE: NotificationFeedState = {
  readIds: [],
  clearedIds: [],
};

const STORAGE_PREFIX = 'linkhub_notifications_state_v1_';
const MAX_TRACKED_IDS = 500;

function sanitizeIdList(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of input) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        out.push(trimmed);
        if (out.length >= MAX_TRACKED_IDS) break;
      }
    }
  }
  return out;
}

/**
 * Prepends newly marked/cleared IDs ahead of older history so recent links
 * are never silently truncated when the tracked list reaches MAX_TRACKED_IDS.
 */
function prependUniqueIds(newIds: string[], existingIds: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of newIds) {
    if (typeof raw !== 'string') continue;
    const id = raw.trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
      if (out.length >= MAX_TRACKED_IDS) return out;
    }
  }

  for (const raw of existingIds) {
    if (typeof raw !== 'string') continue;
    const id = raw.trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
      if (out.length >= MAX_TRACKED_IDS) return out;
    }
  }

  return out;
}

export function getNotificationStorageKey(userId?: string): string {
  const safeUid = (userId || 'guest').trim() || 'guest';
  return `${STORAGE_PREFIX}${safeUid}`;
}

export function parseNotificationState(raw: string | null): NotificationFeedState {
  if (!raw) return EMPTY_NOTIFICATION_STATE;
  try {
    const parsed = JSON.parse(raw) as Partial<NotificationFeedState>;
    return {
      readIds: sanitizeIdList(parsed?.readIds),
      clearedIds: sanitizeIdList(parsed?.clearedIds),
    };
  } catch {
    return EMPTY_NOTIFICATION_STATE;
  }
}

export function loadNotificationState(userId?: string): NotificationFeedState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return EMPTY_NOTIFICATION_STATE;
    }
    const raw = window.localStorage.getItem(getNotificationStorageKey(userId));
    return parseNotificationState(raw);
  } catch {
    return EMPTY_NOTIFICATION_STATE;
  }
}

export function saveNotificationState(
  userId: string | undefined,
  state: NotificationFeedState
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const payload: NotificationFeedState = {
      readIds: sanitizeIdList(state.readIds),
      clearedIds: sanitizeIdList(state.clearedIds),
    };
    window.localStorage.setItem(getNotificationStorageKey(userId), JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export interface ComputedNotificationFeed {
  items: LinkItem[];
  unreadCount: number;
  readSet: Set<string>;
}

/**
 * Computes active recent notifications (last N hours, excluding cleared items)
 * and exact unread count so clearing or marking all read removes the unread dot.
 */
export function computeNotificationFeed(
  links: LinkItem[],
  state: NotificationFeedState,
  nowMs: number = Date.now(),
  hours: number = 48
): ComputedNotificationFeed {
  const recent = filterLinksAddedWithinHours(links, hours, nowMs);
  const clearedSet = new Set(state.clearedIds);
  const readSet = new Set(state.readIds);
  const items = recent.filter((link) => !clearedSet.has(link.id));
  const unreadCount = items.filter((link) => !readSet.has(link.id)).length;
  return { items, unreadCount, readSet };
}

export function markNotificationRead(
  state: NotificationFeedState,
  id: string
): NotificationFeedState {
  if (!id || state.readIds[0] === id) return state;
  return {
    ...state,
    readIds: prependUniqueIds([id], state.readIds),
  };
}

export function markAllNotificationsRead(
  state: NotificationFeedState,
  visibleIds: string[]
): NotificationFeedState {
  if (visibleIds.length === 0) return state;
  return {
    ...state,
    readIds: prependUniqueIds(visibleIds, state.readIds),
  };
}

export function dismissNotification(
  state: NotificationFeedState,
  id: string
): NotificationFeedState {
  if (!id) return state;
  return {
    readIds: prependUniqueIds([id], state.readIds),
    clearedIds: prependUniqueIds([id], state.clearedIds),
  };
}

export function clearAllNotifications(
  state: NotificationFeedState,
  visibleIds: string[]
): NotificationFeedState {
  if (visibleIds.length === 0) return state;
  return {
    readIds: prependUniqueIds(visibleIds, state.readIds),
    clearedIds: prependUniqueIds(visibleIds, state.clearedIds),
  };
}
