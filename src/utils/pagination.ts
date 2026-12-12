export const CARDS_PER_PAGE = 9;

export interface PaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
  rangeStart: number;
  rangeEnd: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export function getPaginationMeta(
  totalItems: number,
  requestedPage: number,
  pageSize: number = CARDS_PER_PAGE
): PaginationMeta {
  const safeTotal = Math.max(0, Math.floor(totalItems));
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(safeTotal / safeSize));
  const normalizedRequested = Number.isFinite(requestedPage)
    ? Math.floor(requestedPage)
    : 1;
  const currentPage = Math.min(Math.max(1, normalizedRequested), totalPages);
  const startIndex = (currentPage - 1) * safeSize;
  const endIndex = Math.min(startIndex + safeSize, safeTotal);

  return {
    totalItems: safeTotal,
    totalPages,
    currentPage,
    pageSize: safeSize,
    startIndex,
    endIndex,
    rangeStart: safeTotal === 0 ? 0 : startIndex + 1,
    rangeEnd: endIndex,
    hasPrev: currentPage > 1,
    hasNext: currentPage < totalPages,
  };
}

export function paginateItems<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number = CARDS_PER_PAGE
): T[] {
  const { startIndex, endIndex } = getPaginationMeta(
    items.length,
    requestedPage,
    pageSize
  );
  return items.slice(startIndex, endIndex);
}

export type PageToken = number | 'ellipsis';

export function getVisiblePageNumbers(
  currentPage: number,
  totalPages: number
): PageToken[] {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const safeCurrent = Math.min(Math.max(1, Math.floor(currentPage)), safeTotal);

  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  const tokens: PageToken[] = [1];

  const windowStart = Math.max(2, safeCurrent - 1);
  const windowEnd = Math.min(safeTotal - 1, safeCurrent + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis');
  } else {
    for (let p = 2; p < windowStart; p++) {
      tokens.push(p);
    }
  }

  for (let p = windowStart; p <= windowEnd; p++) {
    tokens.push(p);
  }

  if (windowEnd < safeTotal - 1) {
    tokens.push('ellipsis');
  } else {
    for (let p = windowEnd + 1; p < safeTotal; p++) {
      tokens.push(p);
    }
  }

  tokens.push(safeTotal);
  return tokens;
}
