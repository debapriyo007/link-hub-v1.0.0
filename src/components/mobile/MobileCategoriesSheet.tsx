import React, { useEffect } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PiPencilSimpleDuotone } from 'react-icons/pi';
import {
  DashboardSquare01Icon,
  FileAddIcon,
  FolderOpenIcon,
  FavouriteIcon,
  Delete02Icon,
  QrCodeIcon,
} from '@hugeicons/core-free-icons';
import { Category } from '../../types.ts';
import { formatCategoryName } from '../../utils/vaultLogic.ts';
import { playRetroClick } from '../../utils/sound.ts';
import { CategoryIcon } from '../CategoryIcon.tsx';

interface MobileCategoriesSheetProps {
  isOpen: boolean;
  categories: Category[];
  activeCategory: string;
  starredOnly: boolean;
  categoryCounts: Record<string, number>;
  totalLinksCount: number;
  starredCount: number;
  unlockedPrivateSlugs: Set<string>;
  onClose: () => void;
  onSelectCategory: (slug: string) => void;
  onNewCategory: () => void;
  onEditCategory: (cat: Category) => void;
  onDeleteCategory: (cat: Category) => void;
  onShareCategoryQr: (cat: Category) => void;
}

export const MobileCategoriesSheet: React.FC<MobileCategoriesSheetProps> = ({
  isOpen,
  categories,
  activeCategory,
  starredOnly,
  categoryCounts,
  totalLinksCount,
  starredCount,
  unlockedPrivateSlugs: _unlockedPrivateSlugs,
  onClose,
  onSelectCategory,
  onNewCategory,
  onEditCategory,
  onDeleteCategory,
  onShareCategoryQr,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="All Categories"
      className="fixed inset-0 z-50 flex flex-col justify-end bg-zinc-950/45 dark:bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[86dvh] rounded-t-[26px] bg-white border-t border-zinc-200 shadow-[0_-18px_44px_rgba(15,23,42,0.16)] dark:bg-[#121217] dark:border-white/[0.1] dark:shadow-[0_-18px_50px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden"
      >
        {/* Sheet Drag Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-white/[0.16]" aria-hidden="true" />
        </div>

        {/* Sheet Header */}
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <HugeiconsIcon
              icon={DashboardSquare01Icon}
              size={18}
              strokeWidth={2}
              className="text-[#FF9500] shrink-0"
            />
            <h2 className="font-title text-[16px] font-bold text-zinc-900 dark:text-white truncate">
              All Categories ({categories.length})
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onClose();
                onNewCategory();
              }}
              className="h-8.5 px-3 rounded-lg bg-[#FF9500] text-[#08090D] font-title font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <HugeiconsIcon icon={FileAddIcon} size={14.5} strokeWidth={2.2} />
              <span>New</span>
            </button>
          </div>
        </div>

        {/* Category List */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Built-in: All Links */}
          <button
            type="button"
            onClick={() => {
              playRetroClick();
              onSelectCategory('all');
              onClose();
            }}
            className={`w-full rounded-2xl px-3.5 py-3 flex items-center justify-between gap-3 border transition-colors cursor-pointer ${
              activeCategory === 'all' && !starredOnly
                ? 'bg-[#FF9500] border-[#FF9500] text-[#08090D]'
                : 'bg-zinc-50 border-zinc-200 text-zinc-900 dark:bg-[#17171D] dark:border-[#2B2B35] dark:text-white'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <HugeiconsIcon
                icon={FolderOpenIcon}
                size={18}
                className={
                  activeCategory === 'all' && !starredOnly ? 'text-[#08090D]' : 'text-[#FF9500]'
                }
              />
              <span className="font-title text-[14px] font-bold truncate">All Links</span>
            </div>
            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                activeCategory === 'all' && !starredOnly ? 'text-[#08090D]' : 'text-zinc-500 dark:text-[#C4C4D2]'
              }`}
            >
              {totalLinksCount}
            </span>
          </button>

          {/* Built-in: Favorites */}
          <button
            type="button"
            onClick={() => {
              playRetroClick();
              onSelectCategory('starred');
              onClose();
            }}
            className={`w-full rounded-2xl px-3.5 py-3 flex items-center justify-between gap-3 border transition-colors cursor-pointer ${
              activeCategory === 'starred' || starredOnly
                ? 'bg-[#FF9500] border-[#FF9500] text-[#08090D]'
                : 'bg-zinc-50 border-zinc-200 text-zinc-900 dark:bg-[#17171D] dark:border-[#2B2B35] dark:text-white'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <HugeiconsIcon
                icon={FavouriteIcon}
                size={18}
                className={
                  activeCategory === 'starred' || starredOnly
                    ? 'text-[#08090D] [&_path]:fill-current'
                    : 'text-[#FF9500] [&_path]:fill-current'
                }
              />
              <span className="font-title text-[14px] font-bold truncate">Favorites</span>
            </div>
            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                activeCategory === 'starred' || starredOnly ? 'text-[#08090D]' : 'text-zinc-500 dark:text-[#C4C4D2]'
              }`}
            >
              {starredCount}
            </span>
          </button>

          {/* User Categories */}
          {categories.map((cat) => {
            const isSelected = activeCategory === cat.slug && !starredOnly;
            const label = formatCategoryName(cat.name);
            const count = categoryCounts[cat.slug] || 0;

            return (
              <div
                key={cat.id}
                className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 border transition-colors ${
                  isSelected
                    ? 'bg-[#FF9500]/14 border-[#FF9500]/65'
                    : 'bg-zinc-50 border-zinc-200 dark:bg-[#17171D] dark:border-[#2B2B35]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onSelectCategory(cat.slug);
                    onClose();
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left py-1 cursor-pointer"
                >
                  <CategoryIcon
                    name={cat.icon || cat.slug}
                    size={18}
                    className="text-[#FF9500] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-title text-[14px] font-bold text-zinc-900 dark:text-white truncate">
                        {label}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-[#A5A5B5] font-mono">
                      {count} {count === 1 ? 'bookmark' : 'bookmarks'}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      onClose();
                      onShareCategoryQr(cat);
                    }}
                    aria-label={`Share ${label} QR`}
                    className="w-8 h-8 rounded-full bg-zinc-200/80 text-zinc-600 hover:text-[#d97706] dark:bg-[#22222B] dark:text-zinc-300 dark:hover:text-[#FF9500] flex items-center justify-center cursor-pointer"
                  >
                    <HugeiconsIcon icon={QrCodeIcon} size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      onClose();
                      onEditCategory(cat);
                    }}
                    aria-label={`Edit ${label}`}
                    className="w-8 h-8 rounded-full bg-zinc-200/80 text-zinc-600 hover:text-zinc-950 dark:bg-[#22222B] dark:text-zinc-300 dark:hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <PiPencilSimpleDuotone size={14.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      onClose();
                      onDeleteCategory(cat);
                    }}
                    aria-label={`Delete ${label}`}
                    className="w-8 h-8 rounded-full bg-zinc-200/80 text-zinc-600 hover:text-red-600 dark:bg-[#22222B] dark:text-zinc-300 dark:hover:text-red-400 flex items-center justify-center cursor-pointer"
                  >
                    <HugeiconsIcon icon={Delete02Icon} size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
