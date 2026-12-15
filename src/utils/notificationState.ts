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
const MAX_TRACKED_IDS = 200;

function sanitizeIdList(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of input) {
    if (typeof item === 'string' && item.trim().length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
      if (out.length >= MAX_TRACKED_IDS) break;
    }
  }
  return out;
}

export function getNotificationStorageKey(userId?: string): string {
  const safeUid = (userId || 'guest').trim() || 'guest';
  return `${STORAGE_PREFIX}${safeUid}`;
}

export function loadNotificationState(userId?: string): NotificationFeedState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return EMPTY_NOTIFICATION_STATE;
    }
    const raw = window.localStorage.getItem(getNotificationStorageKey(userId));
    if (!raw) return EMPTY_NOTIFICATION_STATE;
    const parsed = JSON.parse(raw) as Partial<NotificationFeedState>;
    return {
      readIds: sanitizeIdList(parsed.readIds),
      clearedIds: sanitizeIdList(parsed.clearedIds),
    };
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
  if (!id || state.readIds.includes(id)) return state;
  return {
    ...state,
    readIds: [id, ...state.readIds].slice(0, MAX_TRACKED_IDS),
  };
}

export function markAllNotificationsRead(
  state: NotificationFeedState,
  visibleIds: string[]
): NotificationFeedState {
  const merged = new Set(state.readIds);
  for (const id of visibleIds) {
    if (id) merged.add(id);
  }
  return {
    ...state,
    readIds: Array.from(merged).slice(0, MAX_TRACKED_IDS),
  };
}

export function dismissNotification(
  state: NotificationFeedState,
  id: string
): NotificationFeedState {
  if (!id) return state;
  const readSet = new Set(state.readIds);
  readSet.add(id);
  const clearedSet = new Set(state.clearedIds);
  clearedSet.add(id);
  return {
    readIds: Array.from(readSet).slice(0, MAX_TRACKED_IDS),
    clearedIds: Array.from(clearedSet).slice(0, MAX_TRACKED_IDS),
  };
}

export function clearAllNotifications(
  state: NotificationFeedState,
  visibleIds: string[]
): NotificationFeedState {
  const readSet = new Set(state.readIds);
  const clearedSet = new Set(state.clearedIds);
  for (const id of visibleIds) {
    if (id) {
      readSet.add(id);
      clearedSet.add(id);
    }
  }
  return {
    readIds: Array.from(readSet).slice(0, MAX_TRACKED_IDS),
    clearedIds: Array.from(clearedSet).slice(0, MAX_TRACKED_IDS),
  };
}
