import React, { useRef, useState, useEffect, useCallback } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  DashboardSquare01Icon,
  GridViewIcon,
  FolderOpenIcon,
  FavouriteIcon,
  FileAddIcon,
  ArrowRight01Icon,
} from '@hugeicons/core-free-icons';
import { Category } from '../../types.ts';
import { formatCategoryName } from '../../utils/vaultLogic.ts';
import { playRetroClick } from '../../utils/sound.ts';
import { CategoryIcon } from '../CategoryIcon.tsx';

interface MobileCategoriesSectionProps {
  categories: Category[];
  activeCategory: string;
  starredOnly: boolean;
  categoryCounts: Record<string, number>;
  totalLinksCount: number;
  starredCount: number;
  onSelectCategory: (slug: string) => void;
  onViewAllCategories: () => void;
  onNewCategory: () => void;
}

export const MobileCategoriesSection: React.FC<MobileCategoriesSectionProps> = React.memo(
  ({
    categories,
    activeCategory,
    starredOnly,
    categoryCounts,
    totalLinksCount,
    starredCount,
    onSelectCategory,
    onViewAllCategories,
    onNewCategory,
  }) => {
    const railRef = useRef<HTMLDivElement | null>(null);
    const activeChipRef = useRef<HTMLButtonElement | null>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const isAllSelected = activeCategory === 'all' && !starredOnly;
    const isFavoritesSelected = activeCategory === 'starred' || starredOnly;
    const useHorizontalRail = categories.length >= 3;

    const updateScrollEdges = useCallback(() => {
      const el = railRef.current;
      if (!el) {
        setCanScrollLeft(false);
        setCanScrollRight(false);
        return;
      }
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }, []);

    useEffect(() => {
      if (!useHorizontalRail) return;
      updateScrollEdges();
      window.addEventListener('resize', updateScrollEdges);
      return () => window.removeEventListener('resize', updateScrollEdges);
    }, [useHorizontalRail, categories.length, updateScrollEdges]);

    useEffect(() => {
      if (!useHorizontalRail || !activeChipRef.current) return;
      activeChipRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'nearest',
        block: 'nearest',
      });
    }, [activeCategory, useHorizontalRail]);

    return (
      <section aria-label="Categories" className="w-full space-y-2">
        {/* Header Row: Hugeicons Grid Icon + CATEGORIES (N) + Compact New & View All Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <HugeiconsIcon
              icon={DashboardSquare01Icon}
              size={15}
              strokeWidth={2}
              className="text-[#ff9000] shrink-0"
            />
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 truncate select-none">
              CATEGORIES ({categories.length})
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onNewCategory();
              }}
              aria-label="New Category"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#ff9000]/[0.1] hover:bg-[#ff9000]/[0.18] dark:bg-[#ff9000]/[0.09] dark:hover:bg-[#ff9000]/[0.18] border border-[#ff9000]/55 hover:border-[#ff9000] text-[#b45309] dark:text-[#ff9000] font-title text-[11px] font-bold uppercase tracking-[0.05em] active:scale-[0.97] transition-all cursor-pointer shrink-0"
            >
              <HugeiconsIcon icon={FileAddIcon} size={13.5} strokeWidth={2} className="shrink-0" />
              <span>New</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onViewAllCategories();
              }}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-800 dark:bg-[#16161b] dark:hover:bg-[#1c1c23] dark:border-white/[0.11] hover:border-[#ff9000]/50 text-[11.5px] font-semibold dark:text-zinc-100 active:scale-[0.97] transition-all cursor-pointer shrink-0"
            >
              <HugeiconsIcon
                icon={GridViewIcon}
                size={13.5}
                strokeWidth={2}
                className="text-[#ff9000] shrink-0"
              />
              <span>View All</span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={13}
                strokeWidth={2.2}
                className="text-zinc-500 dark:text-zinc-400 shrink-0"
              />
            </button>
          </div>
        </div>

        {/* Organized Full-Width Category Tray: Core 2-Col Bar + Smooth Horizontal Scrollable Category Rail */}
        <div className="w-full rounded-xl bg-white border border-zinc-200/90 shadow-xs dark:shadow-none dark:bg-[#111115] dark:border-white/[0.09] p-1.5 space-y-1.5">
          {/* Row 1: Primary Core Views (All Links | Favorites) */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onSelectCategory('all');
              }}
              aria-pressed={isAllSelected}
              className={`flex items-center justify-between gap-2 h-9.5 px-2.5 rounded-lg text-[12.5px] transition-all cursor-pointer active:scale-[0.98] border min-w-0 ${
                isAllSelected
                  ? 'bg-[#ff9000] border-[#ff9000] text-black font-bold'
                  : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:bg-[#16161b] dark:border-white/[0.1] dark:text-zinc-200 dark:hover:bg-[#1c1c23] hover:border-[#ff9000]/45 font-medium'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <HugeiconsIcon
                  icon={FolderOpenIcon}
                  size={16}
                  strokeWidth={2}
                  className={isAllSelected ? 'text-black shrink-0' : 'text-[#ff9000] shrink-0'}
                />
                <span className="truncate">All Links</span>
              </span>
              <span
                className={`font-mono min-w-[22px] h-[20px] px-1.5 rounded-md text-[10.5px] font-semibold leading-none tabular-nums inline-flex items-center justify-center shrink-0 ${
                  isAllSelected
                    ? 'bg-black/20 text-black'
                    : 'bg-white border border-zinc-200 text-zinc-700 dark:bg-[#0c0c10] dark:border-white/[0.07] dark:text-zinc-300'
                }`}
              >
                {totalLinksCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onSelectCategory('starred');
              }}
              aria-pressed={isFavoritesSelected}
              className={`flex items-center justify-between gap-2 h-9.5 px-2.5 rounded-lg text-[12.5px] transition-all cursor-pointer active:scale-[0.98] border min-w-0 ${
                isFavoritesSelected
                  ? 'bg-[#ff9000] border-[#ff9000] text-black font-bold'
                  : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:bg-[#16161b] dark:border-white/[0.1] dark:text-zinc-200 dark:hover:bg-[#1c1c23] hover:border-[#ff9000]/45 font-medium'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <HugeiconsIcon
                  icon={FavouriteIcon}
                  size={16}
                  strokeWidth={2}
                  className={
                    isFavoritesSelected
                      ? 'text-black [&_path]:fill-current shrink-0'
                      : 'text-[#ff9000] [&_path]:fill-current shrink-0'
                  }
                />
                <span className="truncate">Favorites</span>
              </span>
              <span
                className={`font-mono min-w-[22px] h-[20px] px-1.5 rounded-md text-[10.5px] font-semibold leading-none tabular-nums inline-flex items-center justify-center shrink-0 ${
                  isFavoritesSelected
                    ? 'bg-black/20 text-black'
                    : 'bg-white border border-zinc-200 text-zinc-700 dark:bg-[#0c0c10] dark:border-white/[0.07] dark:text-zinc-300'
                }`}
              >
                {starredCount}
              </span>
            </button>
          </div>

          {/* Hairline Divider */}
          <div aria-hidden="true" className="h-px bg-zinc-200 dark:bg-white/[0.07]" />

          {/* Row 2: Scalable User Categories (Full-width when <=2, Horizontal Scrollable Rail when 3+) */}
          {categories.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onNewCategory();
              }}
              aria-label="Create new category"
              className="w-full flex items-center justify-center gap-1.5 h-9.5 px-2.5 rounded-lg bg-[#ff9000]/[0.08] hover:bg-[#ff9000]/[0.16] border border-[#ff9000]/45 hover:border-[#ff9000] text-[#b45309] dark:text-[#ff9000] font-title text-[11.5px] font-bold uppercase tracking-[0.06em] active:scale-[0.98] transition-all cursor-pointer"
            >
              <HugeiconsIcon icon={FileAddIcon} size={15} strokeWidth={2} className="shrink-0" />
              <span>New Category</span>
            </button>
          ) : !useHorizontalRail ? (
            <div
              className={`grid gap-1.5 ${categories.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}
            >
              {categories.map((cat) => {
                const isSelected = activeCategory === cat.slug && !starredOnly;
                const label = formatCategoryName(cat.name);
                const count = categoryCounts[cat.slug] || 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      onSelectCategory(cat.slug);
                    }}
                    aria-pressed={isSelected}
                    className={`flex items-center justify-between gap-2 h-9.5 px-2.5 rounded-lg text-[12.5px] transition-all cursor-pointer active:scale-[0.98] border min-w-0 ${
                      isSelected
                        ? 'bg-[#ff9000] border-[#ff9000] text-black font-bold'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:bg-[#16161b] dark:border-white/[0.1] dark:text-zinc-200 dark:hover:bg-[#1c1c23] hover:border-[#ff9000]/45 font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <CategoryIcon
                        name={cat.icon || cat.slug}
                        size={16}
                        strokeWidth={1.95}
                        className={isSelected ? 'text-black shrink-0' : 'text-[#ff9000] shrink-0'}
                      />
                      <span className="truncate">{label}</span>
                    </span>
                    <span
                      className={`font-mono min-w-[22px] h-[20px] px-1.5 rounded-md text-[10.5px] font-semibold leading-none tabular-nums inline-flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-black/20 text-black'
                          : 'bg-white border border-zinc-200 text-zinc-700 dark:bg-[#0c0c10] dark:border-white/[0.07] dark:text-zinc-300'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="relative">
              <div
                ref={railRef}
                onScroll={updateScrollEdges}
                aria-label="Category tabs"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-proximity"
              >
                {categories.map((cat) => {
                  const isSelected = activeCategory === cat.slug && !starredOnly;
                  const label = formatCategoryName(cat.name);
                  const count = categoryCounts[cat.slug] || 0;
                  return (
                    <button
                      key={cat.id}
                      ref={isSelected ? activeChipRef : null}
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        onSelectCategory(cat.slug);
                      }}
                      aria-pressed={isSelected}
                      className={`flex items-center justify-between gap-2 h-9.5 px-2.5 rounded-lg text-[12.5px] transition-all cursor-pointer active:scale-[0.98] border shrink-0 snap-start whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#ff9000] border-[#ff9000] text-black font-bold'
                          : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:bg-[#16161b] dark:border-white/[0.1] dark:text-zinc-200 dark:hover:bg-[#1c1c23] hover:border-[#ff9000]/45 font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <CategoryIcon
                          name={cat.icon || cat.slug}
                          size={15.5}
                          strokeWidth={1.95}
                          className={isSelected ? 'text-black shrink-0' : 'text-[#ff9000] shrink-0'}
                        />
                        <span>{label}</span>
                      </span>
                      <span
                        className={`font-mono min-w-[20px] h-[19px] px-1.5 rounded-md text-[10.5px] font-semibold leading-none tabular-nums inline-flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-black/20 text-black'
                            : 'bg-white border border-zinc-200 text-zinc-700 dark:bg-[#0c0c10] dark:border-white/[0.07] dark:text-zinc-300'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Subtle Edge Fade Cues Indicating Smooth Horizontal Scroll */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-white dark:from-[#111115] to-transparent transition-opacity duration-200 ${
                  canScrollLeft ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-white dark:from-[#111115] to-transparent transition-opacity duration-200 ${
                  canScrollRight ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
          )}
        </div>
      </section>
    );
  }
);

