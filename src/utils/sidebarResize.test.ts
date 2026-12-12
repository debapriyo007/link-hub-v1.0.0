import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIDEBAR_COMPACT_WIDTH,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_EXPANDED_WIDTH,
  clampSidebarExpandedWidth,
  computeSidebarDragState,
  formatShortSidebarLinkLabel,
} from './sidebarResize';

test('computeSidebarDragState snaps to compact icon rail when dragged left past threshold', () => {
  const result = computeSidebarDragState(120, 12, false);
  assert.deepEqual(result, {
    width: SIDEBAR_COMPACT_WIDTH,
    isShrunk: true,
  });
});

test('computeSidebarDragState clamps expanded width between min and max bounds', () => {
  assert.deepEqual(computeSidebarDragState(180, 12, false), {
    width: SIDEBAR_MIN_EXPANDED_WIDTH,
    isShrunk: false,
  });
  assert.deepEqual(computeSidebarDragState(290, 12, false), {
    width: 278,
    isShrunk: false,
  });
  assert.deepEqual(computeSidebarDragState(500, 12, false), {
    width: SIDEBAR_MAX_WIDTH,
    isShrunk: false,
  });
});

test('computeSidebarDragState expands cleanly when dragged outward from shrunk rail', () => {
  assert.deepEqual(computeSidebarDragState(240, 12, true), {
    width: 228,
    isShrunk: false,
  });
});

test('clampSidebarExpandedWidth handles invalid, small, and large stored values', () => {
  assert.equal(clampSidebarExpandedWidth(null), SIDEBAR_DEFAULT_WIDTH);
  assert.equal(clampSidebarExpandedWidth('not-a-number'), SIDEBAR_DEFAULT_WIDTH);
  assert.equal(clampSidebarExpandedWidth(90), SIDEBAR_MIN_EXPANDED_WIDTH);
  assert.equal(clampSidebarExpandedWidth(264), 264);
  assert.equal(clampSidebarExpandedWidth(600), SIDEBAR_MAX_WIDTH);
});

test('formatShortSidebarLinkLabel returns concise labels for long bookmark titles', () => {
  assert.equal(
    formatShortSidebarLinkLabel('GitHub Enterprise & Actions CI/CD', 'github.com'),
    'GitHub'
  );
  assert.equal(
    formatShortSidebarLinkLabel('Linear Issue Tracking & Sprint Engine', 'linear.app'),
    'Linear'
  );
  assert.equal(
    formatShortSidebarLinkLabel('Wallpaperflare Official Resource & Web Portal', 'wallpaperflare.com'),
    'Wallpaperflare'
  );
  assert.equal(
    formatShortSidebarLinkLabel('MDN Web Docs & JavaScript Reference', 'developer.mozilla.org'),
    'MDN Web'
  );
  assert.equal(
    formatShortSidebarLinkLabel('Hacker News Daily Tech Digest', 'news.ycombinator.com'),
    'Hacker News'
  );
  assert.equal(formatShortSidebarLinkLabel('', 'ocw.mit.edu'), 'ocw.mit.edu');
});
