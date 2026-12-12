import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARDS_PER_PAGE,
  getPaginationMeta,
  paginateItems,
  getVisiblePageNumbers,
} from './pagination';

test('CARDS_PER_PAGE defaults to 9', () => {
  assert.equal(CARDS_PER_PAGE, 9);
});

test('handles 0 items and <= 9 items as a single page', () => {
  const empty = getPaginationMeta(0, 1);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.currentPage, 1);
  assert.equal(empty.rangeStart, 0);
  assert.equal(empty.rangeEnd, 0);
  assert.equal(empty.hasPrev, false);
  assert.equal(empty.hasNext, false);

  const exactNine = getPaginationMeta(9, 1);
  assert.equal(exactNine.totalPages, 1);
  assert.equal(exactNine.rangeStart, 1);
  assert.equal(exactNine.rangeEnd, 9);
  assert.equal(exactNine.hasNext, false);
});

test('splits after 9 cards into multiple pages correctly', () => {
  const tenPage1 = getPaginationMeta(10, 1);
  assert.equal(tenPage1.totalPages, 2);
  assert.equal(tenPage1.rangeStart, 1);
  assert.equal(tenPage1.rangeEnd, 9);
  assert.equal(tenPage1.hasPrev, false);
  assert.equal(tenPage1.hasNext, true);

  const tenPage2 = getPaginationMeta(10, 2);
  assert.equal(tenPage2.currentPage, 2);
  assert.equal(tenPage2.rangeStart, 10);
  assert.equal(tenPage2.rangeEnd, 10);
  assert.equal(tenPage2.hasPrev, true);
  assert.equal(tenPage2.hasNext, false);

  const items = Array.from({ length: 20 }, (_, i) => i + 1);
  assert.deepEqual(paginateItems(items, 1), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(paginateItems(items, 2), [10, 11, 12, 13, 14, 15, 16, 17, 18]);
  assert.deepEqual(paginateItems(items, 3), [19, 20]);
});

test('clamps out-of-range page numbers safely', () => {
  const tooHigh = getPaginationMeta(12, 99);
  assert.equal(tooHigh.currentPage, 2);
  assert.equal(tooHigh.rangeStart, 10);
  assert.equal(tooHigh.rangeEnd, 12);

  const tooLow = getPaginationMeta(12, -3);
  assert.equal(tooLow.currentPage, 1);
  assert.equal(tooLow.rangeStart, 1);
  assert.equal(tooLow.rangeEnd, 9);
});

test('builds clean visible page tokens with ellipsis for large counts', () => {
  assert.deepEqual(getVisiblePageNumbers(1, 3), [1, 2, 3]);
  assert.deepEqual(getVisiblePageNumbers(1, 7), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(getVisiblePageNumbers(1, 10), [1, 2, 'ellipsis', 10]);
  assert.deepEqual(getVisiblePageNumbers(5, 10), [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
  assert.deepEqual(getVisiblePageNumbers(10, 10), [1, 'ellipsis', 9, 10]);
});
