import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Star,
  SquarePen,
  Trash2,
  FolderOpen,
  FolderPlus,
  GripVertical,
  QrCode,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LayoutGrid,
} from 'lucide-react';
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
    const [isMobileExpanded, setIsMobileExpanded] = useState(false);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const pillRefs = useRef<Record<string, HTMLElement | null>>({});
    const prevCategoryCountRef = useRef<number>(categories.length);

    useEffect(() => {
      if (categories.length > prevCategoryCountRef.current && scrollContainerRef.current) {
        const el = scrollContainerRef.current;
        requestAnimationFrame(() => {
          el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
        });
      }
      prevCategoryCountRef.current = categories.length;
    }, [categories.length]);

    // Smoothly center the active category pill in horizontal mode when selected
    useEffect(() => {
      if (isMobileExpanded) return;
      const container = scrollContainerRef.current;
      const targetEl = pillRefs.current[activeCategory];
      if (!container || !targetEl) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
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
    }, [activeCategory, isMobileExpanded]);

    const handleScroll = (direction: 'left' | 'right') => {
      playRetroClick();
      if (!scrollContainerRef.current) return;
      const offset = direction === 'left' ? -240 : 240;
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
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
      <div className="w-full flex flex-col gap-2">
        {/* Top Row Above Category Bar — Perfectly Aligned Header Controls */}
        <div className="flex items-center justify-between gap-2 px-0.5 min-h-[28px]">
          {/* Left Side: CATEGORIES (N) */}
          <span className="inline-flex items-center text-[11px] sm:text-xs font-bold uppercase tracking-wider text-zinc-400 select-none truncate leading-none">
            CATEGORIES ({categories.length})
          </span>

          {/* Right Side: Mobile Expand Toggle / Desktop < > Scroll Buttons + NEW CATEGORY */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Mobile-Only: Clean Glass Pill Toggle to Expand / Collapse All Categories in a 2-Column Grid */}
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setIsMobileExpanded((prev) => !prev);
              }}
              aria-expanded={isMobileExpanded}
              aria-label={isMobileExpanded ? 'Collapse categories' : 'View all categories'}
              className={`md:hidden inline-flex items-center justify-center gap-1.5 h-7 px-2.5 rounded-lg border text-[11px] font-semibold leading-none transition-all cursor-pointer shrink-0 ${
                isMobileExpanded
                  ? 'bg-[#ff9000]/15 border-[#ff9000]/45 text-[#ff9000]'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.09] text-zinc-300'
              }`}
            >
              <LayoutGrid size={11} className="text-[#ff9000] shrink-0" />
              <span>{isMobileExpanded ? 'Compact' : 'View All'}</span>
              <ChevronDown
                size={12}
                className={`transition-transform duration-200 shrink-0 ${
                  isMobileExpanded ? 'rotate-180 text-[#ff9000]' : 'text-zinc-400'
                }`}
              />
            </button>

            {/* Desktop Scroll Left Button */}
            <button
              type="button"
              onClick={() => handleScroll('left')}
              aria-label="Scroll categories left"
              title="Scroll left"
              className="hidden md:flex w-8 h-8 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-400 hover:text-white items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft size={15} strokeWidth={2.2} />
            </button>

            {/* Desktop Scroll Right Button */}
            <button
              type="button"
              onClick={() => handleScroll('right')}
              aria-label="Scroll categories right"
              title="Scroll right"
              className="hidden md:flex w-8 h-8 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-400 hover:text-white items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ChevronRight size={15} strokeWidth={2.2} />
            </button>

            {/* New Category Button with FolderPlus Icon */}
            <button
              type="button"
              onClick={onNewCategory}
              className="inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 px-2.5 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wider leading-none text-[#ff9000] hover:text-[#ffa31a] bg-[#ff9000]/[0.08] hover:bg-[#ff9000]/15 border border-[#ff9000]/25 transition-colors cursor-pointer shrink-0"
            >
              <FolderPlus size={13} strokeWidth={2.2} className="sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden xs:inline sm:inline">NEW CATEGORY</span>
              <span className="xs:hidden sm:hidden">NEW</span>
            </button>
          </div>
        </div>

        {/* Category Pills Bar (Clean Glass Card — Expands into a uniform 2-column grid on mobile) */}
        <div className="glass-card rounded-xl sm:rounded-2xl px-2.5 sm:px-3.5">
          <div
            ref={scrollContainerRef}
            className={`w-full py-2.5 ${
              isMobileExpanded
                ? 'overflow-visible md:overflow-x-auto md:no-scrollbar md:touch-pan-x'
                : 'overflow-x-auto no-scrollbar touch-pan-x'
            }`}
          >
            <div
              className={
                isMobileExpanded
                  ? 'grid grid-cols-2 gap-2 w-full md:flex md:flex-nowrap md:items-center md:gap-2 md:min-w-max'
                  : 'flex items-center gap-1.5 sm:gap-2 min-w-max'
              }
            >
              {/* All Links Tab */}
              <button
                ref={(el) => {
                  pillRefs.current['all'] = el;
                }}
                type="button"
                onClick={() => {
                  onSelectCategory('all');
                  if (isMobileExpanded) setIsMobileExpanded(false);
                }}
                className={`flex items-center justify-between gap-2 px-3 h-9 md:h-auto md:py-1.5 rounded-xl md:rounded-lg text-[11px] sm:text-xs font-medium transition-all duration-150 cursor-pointer border ${
                  isMobileExpanded ? 'w-full md:w-auto' : ''
                } ${
                  activeCategory === 'all'
                    ? 'bg-[#ff9000] text-black border-[#ff9000] font-bold shadow-sm shadow-[#ff9000]/25'
                    : 'glass-input text-zinc-300 hover:bg-white/[0.08]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-4 h-4 flex items-center justify-center shrink-0">
                    <FolderOpen
                      size={13}
                      className={activeCategory === 'all' ? 'text-black' : 'text-[#ff9000]'}
                    />
                  </span>
                  <span className="truncate">All Links</span>
                </span>
                <span
                  className={`min-w-[22px] h-5 px-1.5 rounded-full text-[10px] font-bold leading-none inline-flex items-center justify-center shrink-0 ${
                    activeCategory === 'all'
                      ? 'bg-black/20 text-black'
                      : 'bg-black/40 text-zinc-400'
                  }`}
                >
                  {totalLinksCount}
                </span>
              </button>

              {/* Starred / Favorites Tab */}
              <button
                ref={(el) => {
                  pillRefs.current['starred'] = el;
                }}
                type="button"
                onClick={() => {
                  onSelectCategory('starred');
                  if (isMobileExpanded) setIsMobileExpanded(false);
                }}
                className={`flex items-center justify-between gap-2 px-3 h-9 md:h-auto md:py-1.5 rounded-xl md:rounded-lg text-[11px] sm:text-xs font-medium transition-all duration-150 cursor-pointer border ${
                  isMobileExpanded ? 'w-full md:w-auto' : ''
                } ${
                  activeCategory === 'starred'
                    ? 'bg-[#ff9000] text-black border-[#ff9000] font-bold shadow-sm shadow-[#ff9000]/25'
                    : 'glass-input text-zinc-300 hover:bg-white/[0.08]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-4 h-4 flex items-center justify-center shrink-0">
                    <Star
                      size={13}
                      className={
                        activeCategory === 'starred'
                          ? 'text-black fill-black'
                          : 'text-[#ff9000] fill-[#ff9000]'
                      }
                    />
                  </span>
                  <span className="truncate">Favorites</span>
                </span>
                <span
                  className={`min-w-[22px] h-5 px-1.5 rounded-full text-[10px] font-bold leading-none inline-flex items-center justify-center shrink-0 ${
                    activeCategory === 'starred'
                      ? 'bg-black/20 text-black'
                      : 'bg-black/40 text-zinc-400'
                  }`}
                >
                  {starredCount}
                </span>
              </button>

              {/* Divider (Hidden in 2-column mobile grid so rows stay strictly aligned) */}
              <div
                className={`w-[1px] h-5 bg-white/[0.1] mx-0.5 sm:mx-1 ${
                  isMobileExpanded ? 'hidden md:block' : ''
                }`}
              />

              {/* Category Pills */}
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
                    className={`group flex items-center rounded-xl md:rounded-lg transition-all duration-150 border select-none ${
                      isMobileExpanded ? 'w-full md:w-auto h-9 md:h-auto' : 'h-9 md:h-auto'
                    } ${isDragging ? 'opacity-45 scale-95 border-[#ff9000]' : ''} ${
                      isDragOver
                        ? 'ring-2 ring-[#ff9000] border-[#ff9000] scale-[1.03] bg-[#ff9000]/15'
                        : isActive
                          ? 'bg-[#ff9000] text-black border-[#ff9000] font-bold shadow-sm shadow-[#ff9000]/20'
                          : 'glass-input text-zinc-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    {/* Desktop-Only Drag Grip Handle */}
                    <span
                      className={`hidden md:inline-flex pl-2 pr-0.5 cursor-grab active:cursor-grabbing transition-opacity ${
                        isActive
                          ? 'text-black/60 hover:text-black'
                          : 'text-zinc-500 group-hover:text-zinc-300'
                      }`}
                      title="Drag to reorder"
                    >
                      <GripVertical size={12} />
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat.slug);
                        if (isMobileExpanded) setIsMobileExpanded(false);
                      }}
                      className={`flex items-center justify-between gap-2 px-3 md:pl-1 md:pr-2.5 md:group-hover:pr-1.5 h-full md:py-1.5 text-[11px] sm:text-xs font-medium cursor-pointer ${
                        isMobileExpanded ? 'w-full md:w-auto' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="w-4 h-4 flex items-center justify-center shrink-0">
                          <CategoryIcon
                            name={cat.icon || cat.slug}
                            size={13}
                            className={isActive ? 'text-black' : 'text-[#ff9000]'}
                          />
                        </span>
                        <span className="truncate max-w-[125px] sm:max-w-[140px] font-medium text-[11px] sm:text-xs">
                          {displayCatName}
                        </span>
                      </span>
                      <span
                        className={`min-w-[22px] h-5 px-1.5 rounded-full text-[10px] font-bold leading-none inline-flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-black/20 text-black'
                            : 'bg-black/40 text-zinc-400'
                        }`}
                      >
                        {count}
                      </span>
                    </button>

                    {/* Desktop Hover-Only Category Actions: Barcode/QR, Edit (SquarePen), Delete */}
                    <div className="hidden md:group-hover:flex items-center gap-0.5 pr-1.5 animate-in fade-in duration-100">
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
                              : 'text-zinc-400 hover:bg-white/[0.08] hover:text-[#ff9000]'
                          }`}
                          title={`Share "${cat.name}" via QR or Code`}
                          aria-label={`Share ${cat.name} QR`}
                        >
                          <QrCode size={12} />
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
                            : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                        }`}
                        title={`Edit "${cat.name}"`}
                        aria-label={`Edit ${cat.name}`}
                      >
                        <SquarePen size={12} strokeWidth={2.2} />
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
                            : 'text-zinc-400 hover:bg-red-500/15 hover:text-red-400'
                        }`}
                        title={`Delete "${cat.name}"`}
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Desktop Drag Hint */}
              {categories.length > 1 && (
                <span className="hidden lg:inline-flex items-center gap-1 text-[10px] font-mono text-zinc-500 ml-2 select-none">
                  <GripVertical size={11} className="text-zinc-600" />
                  Drag to reorder
                </span>
              )}
            </div>
          </div>

          {/* Mobile-Only Sleek Integrated Active Category Controls Bar (< md) */}
          {activeCustomCategory && (
            <div className="md:hidden flex items-center justify-between gap-2 py-2 border-t border-white/[0.07]">
              <div className="flex items-center gap-2 min-w-0 pl-0.5">
                <span className="w-4 h-4 flex items-center justify-center shrink-0">
                  <CategoryIcon
                    name={activeCustomCategory.icon || activeCustomCategory.slug}
                    size={13}
                    className="text-[#ff9000]"
                  />
                </span>
                <span className="text-[11px] font-semibold text-zinc-200 truncate">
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
                  className="w-7 h-7 rounded-lg glass-input text-zinc-300 active:text-white disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft size={13} />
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
                  className="w-7 h-7 rounded-lg glass-input text-zinc-300 active:text-white disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight size={13} />
                </button>

                {isActivePrivateUnlocked && (
                  <button
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      onShareCategoryQr(activeCustomCategory);
                    }}
                    aria-label={`Share ${activeCustomCategory.name} QR`}
                    className="w-7 h-7 rounded-lg glass-input text-zinc-300 active:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <QrCode size={12} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onEditCategory(activeCustomCategory);
                  }}
                  aria-label={`Edit ${activeCustomCategory.name}`}
                  className="w-7 h-7 rounded-lg glass-input text-zinc-300 active:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <SquarePen size={12} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onDeleteCategory(activeCustomCategory);
                  }}
                  aria-label={`Delete ${activeCustomCategory.name}`}
                  className="w-7 h-7 rounded-lg glass-input text-zinc-400 active:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);
