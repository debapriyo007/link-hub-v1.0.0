import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  FolderOpen,
  FolderPlus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LayoutGrid,
  GripVertical,
} from 'lucide-react';
import {
  PiPencilSimpleDuotone,
  PiTrashDuotone,
  PiCaretLeftBold,
  PiCaretRightBold,
} from 'react-icons/pi';
import { HugeiconsIcon } from '@hugeicons/react';
import { FileAddIcon, QrCodeIcon, FavouriteIcon } from '@hugeicons/core-free-icons';
import { Category } from '../types.ts';
import { formatCategoryName } from '../utils/vaultLogic.ts';
import { playRetroClick } from '../utils/sound.ts';
import { CategoryIcon } from './CategoryIcon.tsx';

interface CategoryPillsProps {
  categories: Category[];
  activeCategory: string;
  onSelectCategory: (slug: string) => void;
  onNewCategory: () => void;
  onEditCategory: (cat: Category) => void;
  onDeleteCategory: (cat: Category) => void;
  onReorderCategories: (fromIndex: number, toIndex: number) => void;
  onShareCategoryQr: (cat: Category) => void;
  categoryCounts: Record<string, number>;
  totalLinksCount: number;
  starredCount: number;
  unlockedPrivateSlugs?: Set<string>;
}

export const CategoryPills: React.FC<CategoryPillsProps> = React.memo(
  ({
    categories,
    activeCategory,
    onSelectCategory,
    onNewCategory,
    onEditCategory,
    onDeleteCategory,
    onReorderCategories,
    onShareCategoryQr,
    categoryCounts,
    totalLinksCount,
    starredCount,
    unlockedPrivateSlugs,
  }) => {
    const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
    const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [viewAllOpen, setViewAllOpen] = useState(false);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const viewAllRef = useRef<HTMLDivElement>(null);
    const pillRefs = useRef<Record<string, HTMLElement | null>>({});
    const prevCategoryCountRef = useRef<number>(categories.length);

    useEffect(() => {
      if (!viewAllOpen) return;
      const handleClickOutside = (e: MouseEvent) => {
        if (viewAllRef.current && !viewAllRef.current.contains(e.target as Node)) {
          setViewAllOpen(false);
        }
      };
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setViewAllOpen(false);
      };
      window.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('keydown', handleEscape);
      return () => {
        window.removeEventListener('mousedown', handleClickOutside);
        window.removeEventListener('keydown', handleEscape);
      };
    }, [viewAllOpen]);

    const updateScrollButtons = useCallback(() => {
      const el = scrollContainerRef.current;
      if (!el) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      setCanScrollLeft(el.scrollLeft > 2);
      setCanScrollRight(maxScroll - el.scrollLeft > 2);
    }, []);

    useEffect(() => {
      updateScrollButtons();
      const el = scrollContainerRef.current;
      if (!el) return;

      const onScroll = () => updateScrollButtons();
      el.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', updateScrollButtons);

      let resizeObserver: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => updateScrollButtons());
        resizeObserver.observe(el);
      }

      return () => {
        el.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', updateScrollButtons);
        resizeObserver?.disconnect();
      };
    }, [categories.length, updateScrollButtons]);

    useEffect(() => {
      if (categories.length > prevCategoryCountRef.current && scrollContainerRef.current) {
        const el = scrollContainerRef.current;
        requestAnimationFrame(() => {
          el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
        });
      }
      prevCategoryCountRef.current = categories.length;
    }, [categories.length]);

    // Smoothly scroll active category pill into comfortable view
    useEffect(() => {
      const container = scrollContainerRef.current;
      const targetEl = pillRefs.current[activeCategory];
      if (!container || !targetEl) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      if (targetRect.left < containerRect.left + 12 || targetRect.right > containerRect.right - 12) {
        const currentScrollLeft = container.scrollLeft;
        const targetCenterOffset =
          targetRect.left -
          containerRect.left +
          currentScrollLeft -
          containerRect.width / 2 +
          targetRect.width / 2;

        container.scrollTo({
          left: Math.max(0, targetCenterOffset),
          behavior: 'smooth',
        });
      }
    }, [activeCategory]);

    const handleScrollStep = (direction: 'left' | 'right') => {
      const el = scrollContainerRef.current;
      if (!el) return;
      playRetroClick();
      const step = Math.max(220, Math.round(el.clientWidth * 0.6));
      el.scrollBy({
        left: direction === 'left' ? -step : step,
        behavior: 'smooth',
      });
    };

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, idx: number) => {
      setDraggedIdx(idx);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(idx));
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>, idx: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragOverIdx !== idx) {
        setDragOverIdx(idx);
      }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetIdx: number) => {
      e.preventDefault();
      const fromIdx =
        draggedIdx !== null ? draggedIdx : parseInt(e.dataTransfer.getData('text/plain'), 10);
      setDraggedIdx(null);
      setDragOverIdx(null);
      if (!Number.isNaN(fromIdx) && fromIdx !== targetIdx) {
        playRetroClick();
        onReorderCategories(fromIdx, targetIdx);
      }
    };

    const handleDragEnd = () => {
      setDraggedIdx(null);
      setDragOverIdx(null);
    };

    const activeCustomIndex = useMemo(
      () => categories.findIndex((c) => c.slug === activeCategory),
      [categories, activeCategory]
    );
    const activeCustomCategory =
      activeCustomIndex >= 0 ? categories[activeCustomIndex] : null;
    const isActivePrivateUnlocked =
      activeCustomCategory &&
      (!activeCustomCategory.isPrivate ||
        Boolean(unlockedPrivateSlugs?.has(activeCustomCategory.slug)));

    return (
      <section aria-label="Categories filter" className="w-full flex flex-col gap-2.5">
        {/* Mobile Header Row (< md): Matches Reference Screenshot (CATEGORIES (N) + View All + NEW) */}
        <div className="flex md:hidden items-center justify-between gap-2 w-full">
          <h2 className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400 select-none">
            CATEGORIES ({categories.length})
          </h2>

          <div className="relative flex items-center gap-2 shrink-0" ref={viewAllRef}>
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setViewAllOpen((prev) => !prev);
              }}
              aria-haspopup="menu"
              aria-expanded={viewAllOpen}
              aria-label="View all categories"
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewAllOpen
                  ? 'bg-zinc-100 dark:bg-[#1c1c23] border-[#ff9000]/60 text-zinc-950 dark:text-white'
                  : 'bg-white hover:bg-zinc-50 border-zinc-200 text-zinc-800 dark:bg-[#15151a] dark:hover:bg-[#1c1c22] dark:border-white/[0.12] dark:text-zinc-100'
              }`}
            >
              <LayoutGrid size={14} strokeWidth={2.1} className="text-[#ff9000] shrink-0" />
              <span>View All</span>
              <ChevronDown
                size={13}
                className={`text-zinc-500 dark:text-zinc-400 transition-transform duration-150 ${
                  viewAllOpen ? 'rotate-180 text-[#ff9000]' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setViewAllOpen(false);
                onNewCategory();
              }}
              aria-label="New Category"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#ff9000]/[0.1] hover:bg-[#ff9000]/[0.18] border border-[#ff9000]/55 hover:border-[#ff9000] text-[#b96500] dark:text-[#ff9000] text-[12px] font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderPlus size={14.5} strokeWidth={2.2} className="shrink-0" />
              <span>NEW</span>
            </button>

            {viewAllOpen && (
              <div
                role="menu"
                aria-label="All categories"
                className="absolute right-0 top-[calc(100%+6px)] w-56 max-w-[calc(100vw-1.75rem)] max-h-72 overflow-y-auto overscroll-contain bg-white dark:bg-[#141418] border border-zinc-200 dark:border-white/[0.12] shadow-[0_18px_40px_rgba(15,23,42,0.16)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.92)] rounded-xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-0.5"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    playRetroClick();
                    onSelectCategory('all');
                    setViewAllOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    activeCategory === 'all'
                      ? 'bg-[#ff9000]/18 text-[#b45309] dark:text-[#ff9000] font-semibold'
                      : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FolderOpen size={14} className="text-[#ff9000] shrink-0" />
                    <span className="truncate">All Links</span>
                  </span>
                  <span className="font-title text-[11.5px] font-semibold text-zinc-500 dark:text-zinc-400">
                    {totalLinksCount}
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    playRetroClick();
                    onSelectCategory('starred');
                    setViewAllOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    activeCategory === 'starred'
                      ? 'bg-[#ff9000]/18 text-[#b45309] dark:text-[#ff9000] font-semibold'
                      : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <HugeiconsIcon
                      icon={FavouriteIcon}
                      size={14}
                      strokeWidth={2}
                      className="text-[#ff9000] [&_path]:fill-current shrink-0"
                    />
                    <span className="truncate">Favorites</span>
                  </span>
                  <span className="font-title text-[11.5px] font-semibold text-zinc-500 dark:text-zinc-400">
                    {starredCount}
                  </span>
                </button>

                {categories.length > 0 && <div className="my-1 border-t border-zinc-200 dark:border-white/[0.08]" />}

                {categories.map((cat) => {
                  const isActive = activeCategory === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playRetroClick();
                        onSelectCategory(cat.slug);
                        setViewAllOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#ff9000]/18 text-[#b45309] dark:text-[#ff9000] font-semibold'
                          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.07]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <CategoryIcon
                          name={cat.icon || cat.slug}
                          size={14}
                          className="text-[#ff9000] shrink-0"
                        />
                        <span className="truncate">{formatCategoryName(cat.name)}</span>
                      </span>
                      <span className="font-title text-[11.5px] font-semibold text-zinc-500 dark:text-zinc-400">
                        {categoryCounts[cat.slug] || 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Desktop Header Row (md+): CATEGORIES (N) + Scroll Arrows + NEW CATEGORY */}
        <div className="hidden md:flex items-center justify-between gap-2 w-full">
          <h2 className="font-mono text-[11px] sm:text-[11.5px] font-semibold uppercase tracking-[0.13em] text-zinc-500 dark:text-zinc-400 select-none">
            CATEGORIES ({categories.length})
          </h2>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleScrollStep('left')}
              disabled={!canScrollLeft}
              title="Scroll left"
              aria-label="Scroll left"
              className={`w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                canScrollLeft
                  ? 'bg-white border-zinc-200 text-zinc-700 hover:border-[#ff9000]/65 hover:text-[#d97706] dark:bg-[#16161b] dark:border-white/[0.14] dark:text-zinc-100 dark:hover:border-[#ff9000]/55 dark:hover:text-[#ff9000] cursor-pointer'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-400 dark:bg-[#121216] dark:border-white/[0.08] dark:text-zinc-600 cursor-default'
              }`}
            >
              <ChevronLeft size={15} strokeWidth={2.2} />
            </button>

            <button
              type="button"
              onClick={() => handleScrollStep('right')}
              disabled={!canScrollRight}
              title="Scroll right"
              aria-label="Scroll right"
              className={`w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                canScrollRight
                  ? 'bg-white border-zinc-200 text-zinc-700 hover:border-[#ff9000]/65 hover:text-[#d97706] dark:bg-[#16161b] dark:border-white/[0.14] dark:text-zinc-100 dark:hover:border-[#ff9000]/55 dark:hover:text-[#ff9000] cursor-pointer'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-400 dark:bg-[#121216] dark:border-white/[0.08] dark:text-zinc-600 cursor-default'
              }`}
            >
              <ChevronRight size={15} strokeWidth={2.2} />
            </button>

            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onNewCategory();
              }}
              aria-label="New Category"
              title="New Category"
              className="font-title inline-flex items-center gap-1.5 h-8 sm:h-8.5 px-3 sm:px-3.5 rounded-lg bg-[#ff9000]/[0.1] hover:bg-[#ff9000]/[0.18] dark:bg-[#ff9000]/[0.08] dark:hover:bg-[#ff9000]/[0.16] border border-[#ff9000]/60 hover:border-[#ff9000] text-[#b45309] dark:text-[#ff9000] text-[11px] sm:text-[11.5px] font-bold uppercase tracking-[0.07em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <HugeiconsIcon icon={FileAddIcon} size={15} strokeWidth={2} className="shrink-0" />
              <span>NEW CATEGORY</span>
            </button>
          </div>
        </div>

        {/* Bordered Horizontal Scrollable Categories Tray */}
        <div className="w-full rounded-2xl md:rounded-xl bg-white/85 border border-zinc-200/90 dark:bg-[#111115]/72 dark:border-white/[0.1] md:dark:border-white/[0.09] backdrop-blur-md p-2 shadow-xs dark:shadow-none">
          <div
            ref={scrollContainerRef}
            className="w-full overflow-x-auto no-scrollbar touch-pan-x"
          >
            <div className="flex items-center gap-2 min-w-max">
              {/* All Links Tab */}
              <button
                ref={(el) => {
                  pillRefs.current['all'] = el;
                }}
                type="button"
                onClick={() => onSelectCategory('all')}
                className={`inline-flex items-center justify-between gap-2.5 h-10.5 md:h-10 px-3.5 rounded-xl md:rounded-lg text-[13px] transition-all duration-150 cursor-pointer border shrink-0 ${
                  activeCategory === 'all'
                    ? 'bg-[#ff9000] hover:bg-[#ffa31a] text-black border-[#ff9000] font-bold'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:bg-[#16161b] dark:border-white/[0.12] md:dark:border-white/[0.1] dark:text-zinc-200 dark:hover:bg-[#1c1c23] hover:border-[#ff9000]/55 font-medium'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <FolderOpen
                    size={18}
                    strokeWidth={2.1}
                    className={
                      activeCategory === 'all'
                        ? 'text-black shrink-0'
                        : 'text-[#c96e00] dark:text-[#ff9000] shrink-0'
                    }
                  />
                  <span className="whitespace-nowrap">All Links</span>
                </span>
                <span
                  className={`font-mono min-w-[22px] h-[22px] px-1.5 rounded-full text-[11px] font-semibold leading-none inline-flex items-center justify-center shrink-0 ${
                    activeCategory === 'all'
                      ? 'bg-black/20 text-black'
                      : 'bg-zinc-100 border border-zinc-200 text-zinc-700 dark:bg-[#0c0c10] dark:border-white/[0.06] dark:text-zinc-300'
                  }`}
                >
                  {totalLinksCount}
                </span>
              </button>

              {/* Favorites Tab */}
              <button
                ref={(el) => {
                  pillRefs.current['starred'] = el;
                }}
                type="button"
                onClick={() => onSelectCategory('starred')}
                className={`inline-flex items-center justify-between gap-2.5 h-10.5 md:h-10 px-3.5 rounded-xl md:rounded-lg text-[13px] transition-all duration-150 cursor-pointer border shrink-0 ${
                  activeCategory === 'starred'
                    ? 'bg-[#ff9000] hover:bg-[#ffa31a] text-black border-[#ff9000] font-bold'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:bg-[#16161b] dark:border-white/[0.12] md:dark:border-white/[0.1] dark:text-zinc-200 dark:hover:bg-[#1c1c23] hover:border-[#ff9000]/55 font-medium'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <HugeiconsIcon
                    icon={FavouriteIcon}
                    size={17}
                    strokeWidth={2}
                    className={
                      activeCategory === 'starred'
                        ? 'text-black [&_path]:fill-current shrink-0'
                        : 'text-[#c96e00] dark:text-[#ff9000] [&_path]:fill-current shrink-0'
                    }
                  />
                  <span className="whitespace-nowrap">Favorites</span>
                </span>
                <span
                  className={`font-mono min-w-[22px] h-[22px] px-1.5 rounded-full text-[11px] font-semibold leading-none inline-flex items-center justify-center shrink-0 ${
                    activeCategory === 'starred'
                      ? 'bg-black/20 text-black'
                      : 'bg-zinc-100 border border-zinc-200 text-zinc-700 dark:bg-[#0c0c10] dark:border-white/[0.06] dark:text-zinc-300'
                  }`}
                >
                  {starredCount}
                </span>
              </button>

              {/* Hairline Divider before Custom Categories */}
              {categories.length > 0 && (
                <div
                  aria-hidden="true"
                  className="w-px h-5 bg-zinc-200 dark:bg-white/[0.12] mx-1 shrink-0"
                />
              )}

              {/* Custom Category Pills */}
              {categories.map((cat, idx) => {
                const isActive = activeCategory === cat.slug;
                const count = categoryCounts[cat.slug] || 0;
                const isDragging = draggedIdx === idx;
                const isDragOver = dragOverIdx === idx && draggedIdx !== idx;
                const isPrivate = Boolean(cat.isPrivate);
                const isPrivateUnlocked = isPrivate && Boolean(unlockedPrivateSlugs?.has(cat.slug));
                const displayCatName = formatCategoryName(cat.name);

                return (
                  <div
                    key={cat.id}
                    ref={(el) => {
                      pillRefs.current[cat.slug] = el;
                    }}
                    draggable
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDrop={(e) => handleDrop(e, idx)}
                    onDragEnd={handleDragEnd}
                    className={`group inline-flex items-center h-10.5 md:h-10 rounded-xl md:rounded-lg transition-all duration-150 border select-none shrink-0 ${
                      isDragging ? 'opacity-45 scale-95 border-[#ff9000]' : ''
                    } ${
                      isDragOver
                        ? 'ring-2 ring-[#ff9000] border-[#ff9000] scale-[1.03] bg-[#ff9000]/15'
                        : isActive
                          ? 'bg-[#ff9000] text-black border-[#ff9000] font-bold'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:bg-[#16161b] dark:border-white/[0.12] md:dark:border-white/[0.1] dark:text-zinc-200 dark:hover:bg-[#1c1c23] hover:border-[#ff9000]/55 font-medium'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectCategory(cat.slug)}
                      className="flex items-center justify-between gap-2.5 pl-3 md:pl-2.5 pr-3 md:group-hover:pr-1.5 h-full text-[13px] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <GripVertical
                          size={13}
                          strokeWidth={2}
                          aria-hidden="true"
                          className={`hidden md:inline-block shrink-0 cursor-grab active:cursor-grabbing ${
                            isActive ? 'text-black/50' : 'text-zinc-400 group-hover:text-zinc-600 dark:text-zinc-600 dark:group-hover:text-zinc-400'
                          }`}
                        />
                        <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">
                          <CategoryIcon
                            name={cat.icon || cat.slug}
                            size={18}
                            className={isActive ? 'text-black' : 'text-[#c96e00] dark:text-[#ff9000]'}
                          />
                        </span>
                        <span className="whitespace-nowrap">{displayCatName}</span>
                      </span>
                      <span
                        className={`font-mono min-w-[22px] h-[22px] px-1.5 rounded-full text-[11px] font-semibold leading-none inline-flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-black/20 text-black'
                            : 'bg-zinc-100 border border-zinc-200 text-zinc-700 dark:bg-[#0c0c10] dark:border-white/[0.06] dark:text-zinc-300'
                        }`}
                      >
                        {count}
                      </span>
                    </button>

                    {/* Desktop Hover Actions */}
                    <div className="hidden md:group-hover:flex items-center gap-0.5 pr-2 animate-in fade-in duration-100">
                      {(!isPrivate || isPrivateUnlocked) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onShareCategoryQr(cat);
                          }}
                          className={`p-1 rounded-md transition-colors cursor-pointer ${
                            isActive
                              ? 'text-black/80 hover:bg-black/15 hover:text-black'
                              : 'text-zinc-500 hover:bg-black/[0.06] dark:text-zinc-400 dark:hover:bg-white/[0.1] hover:text-[#ff9000]'
                          }`}
                          title={`Share "${cat.name}" via QR or Code`}
                          aria-label={`Share ${cat.name} QR`}
                        >
                          <HugeiconsIcon icon={QrCodeIcon} size={13.5} strokeWidth={1.85} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditCategory(cat);
                        }}
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          isActive
                            ? 'text-black/80 hover:bg-black/15 hover:text-black'
                            : 'text-zinc-500 hover:bg-black/[0.06] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.1] dark:hover:text-white'
                        }`}
                        title={`Edit "${cat.name}"`}
                        aria-label={`Edit ${cat.name}`}
                      >
                        <PiPencilSimpleDuotone size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCategory(cat);
                        }}
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          isActive
                            ? 'text-black/80 hover:bg-black/15 hover:text-red-900'
                            : 'text-zinc-500 dark:text-zinc-400 hover:bg-red-500/15 hover:text-red-500 dark:hover:text-red-400'
                        }`}
                        title={`Delete "${cat.name}"`}
                        aria-label={`Delete ${cat.name}`}
                      >
                        <PiTrashDuotone size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile-Only Active Category Controls Bar (< md) */}
        {activeCustomCategory && (
          <div className="md:hidden glass-card rounded-lg px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-4 h-4 flex items-center justify-center shrink-0">
                <CategoryIcon
                  name={activeCustomCategory.icon || activeCustomCategory.slug}
                  size={13}
                  className="text-[#ff9000]"
                />
              </span>
              <span className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                {formatCategoryName(activeCustomCategory.name)}
              </span>
              <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                ({activeCustomIndex + 1}/{categories.length})
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={activeCustomIndex <= 0}
                onClick={() => {
                  if (activeCustomIndex > 0) {
                    playRetroClick();
                    onReorderCategories(activeCustomIndex, activeCustomIndex - 1);
                  }
                }}
                aria-label="Move category left"
                className="w-7 h-7 rounded-lg glass-input text-zinc-600 active:text-zinc-950 dark:text-zinc-300 dark:active:text-white disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
              >
                <PiCaretLeftBold size={13} />
              </button>
              <button
                type="button"
                disabled={activeCustomIndex >= categories.length - 1}
                onClick={() => {
                  if (activeCustomIndex < categories.length - 1) {
                    playRetroClick();
                    onReorderCategories(activeCustomIndex, activeCustomIndex + 1);
                  }
                }}
                aria-label="Move category right"
                className="w-7 h-7 rounded-lg glass-input text-zinc-600 active:text-zinc-950 dark:text-zinc-300 dark:active:text-white disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
              >
                <PiCaretRightBold size={13} />
              </button>

              {isActivePrivateUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onShareCategoryQr(activeCustomCategory);
                  }}
                  aria-label={`Share ${activeCustomCategory.name} QR`}
                  className="w-7 h-7 rounded-lg glass-input text-zinc-600 active:text-[#d97706] dark:text-zinc-300 dark:active:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <HugeiconsIcon icon={QrCodeIcon} size={13.5} strokeWidth={1.85} />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onEditCategory(activeCustomCategory);
                }}
                aria-label={`Edit ${activeCustomCategory.name}`}
                className="w-7 h-7 rounded-lg glass-input text-zinc-600 active:text-zinc-950 dark:text-zinc-300 dark:active:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <PiPencilSimpleDuotone size={13} />
              </button>

              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onDeleteCategory(activeCustomCategory);
                }}
                aria-label={`Delete ${activeCustomCategory.name}`}
                className="w-7 h-7 rounded-lg glass-input text-zinc-500 active:text-red-500 dark:text-zinc-400 dark:active:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
              >
                <PiTrashDuotone size={13} />
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }
);
