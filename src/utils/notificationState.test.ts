import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_NOTIFICATION_STATE,
  computeNotificationFeed,
  markNotificationRead,
  markAllNotificationsRead,
  dismissNotification,
  clearAllNotifications,
  parseNotificationState,
} from './notificationState';
import type { LinkItem } from '../types';

const NOW = 1_750_000_000_000;
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

function makeLink(id: string, ageMs: number): LinkItem {
  return {
    id,
    title: `Link ${id}`,
    url: `https://example.com/${id}`,
    categorySlug: 'development',
    description: '',
    tags: [],
    isFavorite: false,
    clickCount: 0,
    imageUrl: '',
    faviconUrl: '',
    createdAt: NOW - ageMs,
    updatedAt: NOW - ageMs,
  };
}

test('computeNotificationFeed tracks unread count across markAllNotificationsRead and newly added links', () => {
  const initialLinks = [makeLink('a', 10 * MINUTE), makeLink('b', 2 * HOUR)];
  const feed1 = computeNotificationFeed(initialLinks, EMPTY_NOTIFICATION_STATE, NOW, 48);
  assert.equal(feed1.items.length, 2);
  assert.equal(feed1.unreadCount, 2);

  // Mark all read -> unreadCount must be 0
  const afterMark = markAllNotificationsRead(
    EMPTY_NOTIFICATION_STATE,
    feed1.items.map((l) => l.id)
  );
  const feed2 = computeNotificationFeed(initialLinks, afterMark, NOW, 48);
  assert.equal(feed2.items.length, 2);
  assert.equal(feed2.unreadCount, 0);

  // Add a new link -> unreadCount becomes 1, and marking all read drops it back to 0
  const withNewLink = [makeLink('c', 1000), ...initialLinks];
  const feed3 = computeNotificationFeed(withNewLink, afterMark, NOW, 48);
  assert.equal(feed3.items.length, 3);
  assert.equal(feed3.unreadCount, 1);

  const afterSecondMark = markAllNotificationsRead(
    afterMark,
    feed3.items.map((l) => l.id)
  );
  const feed4 = computeNotificationFeed(withNewLink, afterSecondMark, NOW, 48);
  assert.equal(feed4.unreadCount, 0);
});

test('clearAllNotifications empties active list and clears unread badge even for newly added links', () => {
  const links = [makeLink('x', 5 * MINUTE), makeLink('y', 30 * MINUTE)];
  const cleared = clearAllNotifications(
    EMPTY_NOTIFICATION_STATE,
    links.map((l) => l.id)
  );
  const feedAfterClear = computeNotificationFeed(links, cleared, NOW, 48);
  assert.equal(feedAfterClear.items.length, 0);
  assert.equal(feedAfterClear.unreadCount, 0);

  // Adding a fresh link creates 1 new unread notification, which can then be cleared cleanly
  const withAdded = [makeLink('z', 500), ...links];
  const feedAfterAdd = computeNotificationFeed(withAdded, cleared, NOW, 48);
  assert.equal(feedAfterAdd.items.length, 1);
  assert.equal(feedAfterAdd.items[0].id, 'z');
  assert.equal(feedAfterAdd.unreadCount, 1);

  const clearedAgain = clearAllNotifications(
    cleared,
    feedAfterAdd.items.map((l) => l.id)
  );
  const feedFinal = computeNotificationFeed(withAdded, clearedAgain, NOW, 48);
  assert.equal(feedFinal.items.length, 0);
  assert.equal(feedFinal.unreadCount, 0);
});

test('newest read and cleared IDs are never truncated even when history exceeds 500 entries', () => {
  const oldIds = Array.from({ length: 500 }, (_, i) => `old-${i}`);
  const saturatedState = {
    readIds: oldIds,
    clearedIds: oldIds,
  };

  const brandNew = makeLink('brand-new-link', 1000);
  const afterMark = markAllNotificationsRead(saturatedState, [brandNew.id]);
  const feedMarked = computeNotificationFeed([brandNew], afterMark, NOW, 48);
  assert.equal(feedMarked.unreadCount, 0);

  const afterClear = clearAllNotifications(saturatedState, [brandNew.id]);
  const feedCleared = computeNotificationFeed([brandNew], afterClear, NOW, 48);
  assert.equal(feedCleared.items.length, 0);
  assert.equal(feedCleared.unreadCount, 0);
});

test('markNotificationRead and dismissNotification update unread state accurately', () => {
  const links = [makeLink('1', 1000), makeLink('2', 2000)];
  const readOne = markNotificationRead(EMPTY_NOTIFICATION_STATE, '1');
  const feed1 = computeNotificationFeed(links, readOne, NOW, 48);
  assert.equal(feed1.unreadCount, 1);
  assert.equal(feed1.readSet.has('1'), true);

  const dismissed = dismissNotification(readOne, '2');
  const feed2 = computeNotificationFeed(links, dismissed, NOW, 48);
  assert.equal(feed2.items.length, 1);
  assert.equal(feed2.unreadCount, 0);
});

test('parseNotificationState safely handles invalid or empty JSON', () => {
  assert.deepEqual(parseNotificationState(null), EMPTY_NOTIFICATION_STATE);
  assert.deepEqual(parseNotificationState('{bad-json'), EMPTY_NOTIFICATION_STATE);
  assert.deepEqual(
    parseNotificationState(JSON.stringify({ readIds: ['a', '', 'a'], clearedIds: ['b'] })),
    { readIds: ['a'], clearedIds: ['b'] }
  );
});
