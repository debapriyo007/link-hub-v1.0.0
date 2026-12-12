import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getVisiblePageNumbers, PaginationMeta } from '../utils/pagination.ts';
import { playRetroClick } from '../utils/sound.ts';

interface PaginationBarProps {
  meta: PaginationMeta;
  onPageChange: (nextPage: number) => void;
}

export const PaginationBar: React.FC<PaginationBarProps> = React.memo(
  ({ meta, onPageChange }) => {
    if (meta.totalPages <= 1) return null;

    const pageTokens = getVisiblePageNumbers(meta.currentPage, meta.totalPages);

    const handleSelect = (page: number) => {
      if (page < 1 || page > meta.totalPages || page === meta.currentPage) return;
      playRetroClick();
      onPageChange(page);
    };

    return (
      <nav
        aria-label="Bookmarks pagination"
        className="w-full pt-3 mt-1 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.08]"
      >
        <p className="text-[12.5px] font-medium text-zinc-400 select-none">
          Showing{' '}
          <span className="font-title font-semibold text-zinc-200">
            {meta.rangeStart}–{meta.rangeEnd}
          </span>{' '}
          of{' '}
          <span className="font-title font-semibold text-zinc-200">
            {meta.totalItems}
          </span>{' '}
          bookmarks
        </p>

        <div className="inline-flex items-center gap-1.5 flex-wrap justify-center">
          <button
            type="button"
            disabled={!meta.hasPrev}
            onClick={() => handleSelect(meta.currentPage - 1)}
            aria-label="Previous page"
            className={`h-9 px-3 rounded-lg border text-[12.5px] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 ${
              meta.hasPrev
                ? 'bg-[#141418]/85 border-white/[0.12] text-zinc-200 hover:border-[#ff9000]/55 hover:text-[#ff9000] cursor-pointer'
                : 'bg-[#111115]/55 border-white/[0.06] text-zinc-600 cursor-not-allowed'
            }`}
          >
            <ChevronLeft size={15} strokeWidth={2.2} className="shrink-0" />
            <span>Prev</span>
          </button>

          <div className="inline-flex items-center gap-1">
            {pageTokens.map((token, idx) => {
              if (token === 'ellipsis') {
                return (
                  <span
                    key={`ellipsis-${idx}`}
                    aria-hidden="true"
                    className="w-8 h-9 inline-flex items-center justify-center text-xs font-semibold text-zinc-500 select-none"
                  >
                    …
                  </span>
                );
              }

              const isCurrent = token === meta.currentPage;
              return (
                <button
                  key={token}
                  type="button"
                  onClick={() => handleSelect(token)}
                  aria-label={`Page ${token}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`font-title min-w-[36px] h-9 px-2.5 rounded-lg border text-[13px] font-semibold inline-flex items-center justify-center transition-colors shrink-0 ${
                    isCurrent
                      ? 'bg-[#ff9000] border-[#ff9000] text-black font-bold cursor-default'
                      : 'bg-[#141418]/85 border-white/[0.11] text-zinc-300 hover:border-[#ff9000]/55 hover:text-[#ff9000] cursor-pointer'
                  }`}
                >
                  {token}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!meta.hasNext}
            onClick={() => handleSelect(meta.currentPage + 1)}
            aria-label="Next page"
            className={`h-9 px-3 rounded-lg border text-[12.5px] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 ${
              meta.hasNext
                ? 'bg-[#141418]/85 border-white/[0.12] text-zinc-200 hover:border-[#ff9000]/55 hover:text-[#ff9000] cursor-pointer'
                : 'bg-[#111115]/55 border-white/[0.06] text-zinc-600 cursor-not-allowed'
            }`}
          >
            <span>Next</span>
            <ChevronRight size={15} strokeWidth={2.2} className="shrink-0" />
          </button>
        </div>
      </nav>
    );
  }
);
