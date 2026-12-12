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
        className="w-full pt-5 mt-2 flex flex-col items-center justify-center gap-2.5 border-t border-white/[0.08]"
      >
        <div className="inline-flex items-center gap-1 p-1.5 rounded-xl bg-[#121216]/85 backdrop-blur-md border border-white/[0.1] shadow-[0_10px_28px_rgba(0,0,0,0.45)] max-w-full overflow-x-auto no-scrollbar">
          <button
            type="button"
            disabled={!meta.hasPrev}
            onClick={() => handleSelect(meta.currentPage - 1)}
            aria-label="Previous page"
            className={`font-sans h-9 px-3 rounded-lg text-[12.5px] font-medium inline-flex items-center gap-1 transition-all duration-150 shrink-0 ${
              meta.hasPrev
                ? 'text-zinc-300 hover:text-white hover:bg-white/[0.07] active:scale-[0.97] cursor-pointer'
                : 'text-zinc-600 cursor-not-allowed'
            }`}
          >
            <ChevronLeft size={15} strokeWidth={2.2} className="shrink-0" />
            <span>Prev</span>
          </button>

          <span aria-hidden="true" className="w-px h-5 bg-white/[0.09] mx-0.5 shrink-0" />

          <div className="inline-flex items-center gap-1">
            {pageTokens.map((token, idx) => {
              if (token === 'ellipsis') {
                return (
                  <span
                    key={`ellipsis-${idx}`}
                    aria-hidden="true"
                    className="w-8 h-9 inline-flex items-center justify-center font-mono text-xs text-zinc-500 select-none"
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
                  className={`font-mono min-w-[36px] h-9 px-2.5 rounded-lg text-[13px] inline-flex items-center justify-center transition-all duration-150 shrink-0 ${
                    isCurrent
                      ? 'bg-[#ff9000] text-black font-bold shadow-[0_4px_14px_rgba(255,144,0,0.28)] cursor-default'
                      : 'text-zinc-300 font-medium hover:text-white hover:bg-white/[0.08] active:scale-[0.96] cursor-pointer'
                  }`}
                >
                  {token}
                </button>
              );
            })}
          </div>

          <span aria-hidden="true" className="w-px h-5 bg-white/[0.09] mx-0.5 shrink-0" />

          <button
            type="button"
            disabled={!meta.hasNext}
            onClick={() => handleSelect(meta.currentPage + 1)}
            aria-label="Next page"
            className={`font-sans h-9 px-3 rounded-lg text-[12.5px] font-medium inline-flex items-center gap-1 transition-all duration-150 shrink-0 ${
              meta.hasNext
                ? 'text-zinc-300 hover:text-white hover:bg-white/[0.07] active:scale-[0.97] cursor-pointer'
                : 'text-zinc-600 cursor-not-allowed'
            }`}
          >
            <span>Next</span>
            <ChevronRight size={15} strokeWidth={2.2} className="shrink-0" />
          </button>
        </div>

        <p className="font-mono text-[11.5px] text-zinc-500 tracking-[0.02em] select-none text-center">
          Showing{' '}
          <span className="font-semibold text-zinc-300">
            {meta.rangeStart}–{meta.rangeEnd}
          </span>{' '}
          of{' '}
          <span className="font-semibold text-zinc-300">{meta.totalItems}</span>{' '}
          bookmarks
          <span className="mx-2 text-zinc-600" aria-hidden="true">
            •
          </span>
          Page{' '}
          <span className="font-semibold text-zinc-300">{meta.currentPage}</span>{' '}
          of{' '}
          <span className="font-semibold text-zinc-300">{meta.totalPages}</span>
        </p>
      </nav>
    );
  }
);
