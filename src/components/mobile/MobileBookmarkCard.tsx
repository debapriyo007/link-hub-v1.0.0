import React, { useState, useRef, useEffect, useMemo } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PiPencilSimpleDuotone } from 'react-icons/pi';
import {
  StarIcon,
  MoreVerticalIcon,
  Clock01Icon,
  LinkSquare01Icon,
  Copy01Icon,
  Share01Icon,
  Delete02Icon,
  Globe02Icon,
  ViewOffSlashIcon,
} from '@hugeicons/core-free-icons';
import { Category, LinkItem } from '../../types.ts';
import { extractDomain, formatCategoryName, getFaviconCandidates } from '../../utils/vaultLogic.ts';
import { formatMobileRelativeDate } from '../../utils/mobileHelpers.ts';
import { playRetroClick } from '../../utils/sound.ts';

interface MobileBookmarkCardProps {
  link: LinkItem;
  category?: Category;
  onOpen: (link: LinkItem) => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (link: LinkItem) => void;
  onDelete: (id: string) => void;
  onTagClick: (tag: string) => void;
  onCopyUrl: (url: string) => void;
  onShowIncognito: (link: LinkItem) => void;
}

export const MobileBookmarkCard: React.FC<MobileBookmarkCardProps> = React.memo(
  ({
    link,
    category,
    onOpen,
    onToggleFavorite,
    onEdit,
    onDelete,
    onTagClick,
    onCopyUrl,
    onShowIncognito,
  }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const [faviconAttempt, setFaviconAttempt] = useState(0);
    const menuRef = useRef<HTMLDivElement>(null);

    const faviconCandidates = useMemo(
      () => getFaviconCandidates(link.url, link.faviconUrl),
      [link.url, link.faviconUrl]
    );
    const activeFaviconSrc = faviconCandidates[faviconAttempt] || '';

    useEffect(() => {
      setFaviconAttempt(0);
    }, [link.url, link.faviconUrl]);

    useEffect(() => {
      if (!menuOpen) return;
      const handleOutside = (e: MouseEvent) => {
        if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
          setMenuOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }, [menuOpen]);

    const categoryLabel = category ? formatCategoryName(category.name) : 'General';
    const domain = extractDomain(link.url);
    const relativeDate = formatMobileRelativeDate(link.createdAt);
    const visibleTags = (link.tags || []).slice(0, 5);

    const handleNativeShare = async () => {
      setMenuOpen(false);
      playRetroClick();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: link.title,
            text: link.description || link.title,
            url: link.url,
          });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }
      onCopyUrl(link.url);
    };

    return (
      <article className="relative flex flex-col rounded-[16px] bg-[#141418] border border-white/[0.09] transition-colors active:border-[#FF9500]/45 min-w-0">
        {/* TOP ROW: Crisp Favicon + Domain & Category + Favorite, Edit, Three-Dot Menu */}
        <div className="px-3.5 py-3 border-b border-white/[0.07] flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden border ${
                activeFaviconSrc
                  ? 'bg-white border-white/15'
                  : 'bg-[#1D1D24] border-white/[0.1] text-[#FF9500]'
              }`}
            >
              {activeFaviconSrc ? (
                <img
                  src={activeFaviconSrc}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setFaviconAttempt((prev) => prev + 1)}
                  className="w-6 h-6 object-contain"
                />
              ) : (
                <HugeiconsIcon icon={Globe02Icon} size={19} strokeWidth={1.9} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="font-code-mono text-[13px] font-medium text-white leading-tight tracking-[-0.01em] truncate">
                {domain}
              </div>
              <div className="flex items-center gap-1.5 mt-1 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-[7px] h-[7px] rounded-full bg-[#FF9500] shrink-0"
                />
                <span className="text-[11.5px] font-medium text-[#A5A5B5] leading-none truncate">
                  {categoryLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playRetroClick();
                onToggleFavorite(link.id);
              }}
              aria-label={link.isFavorite ? `Unfavorite ${link.title}` : `Favorite ${link.title}`}
              aria-pressed={link.isFavorite}
              className={`w-8.5 h-8.5 rounded-lg border flex items-center justify-center transition-colors active:scale-90 cursor-pointer ${
                link.isFavorite
                  ? 'bg-[#231F18] border-[#FF9500]/45 text-[#FF9500]'
                  : 'bg-[#1B1B22] border-white/[0.1] text-zinc-300 hover:text-[#FF9500]'
              }`}
            >
              <HugeiconsIcon
                icon={StarIcon}
                size={15}
                strokeWidth={link.isFavorite ? 2.2 : 1.9}
                className={link.isFavorite ? '[&_path]:fill-[#FF9500]' : ''}
              />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playRetroClick();
                onEdit(link);
              }}
              aria-label={`Edit ${link.title}`}
              className="w-8.5 h-8.5 rounded-lg bg-[#1B1B22] border border-white/[0.1] text-zinc-200 hover:text-[#FF9500] flex items-center justify-center transition-colors active:scale-90 cursor-pointer"
            >
              <PiPencilSimpleDuotone size={15.5} />
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playRetroClick();
                  setMenuOpen((prev) => !prev);
                }}
                aria-label={`More options for ${link.title}`}
                aria-expanded={menuOpen}
                className={`w-8.5 h-8.5 rounded-lg border flex items-center justify-center transition-colors active:scale-90 cursor-pointer ${
                  menuOpen
                    ? 'bg-[#262630] border-[#FF9500]/50 text-[#FF9500]'
                    : 'bg-[#1B1B22] border-white/[0.1] text-zinc-200 hover:text-white'
                }`}
              >
                <HugeiconsIcon icon={MoreVerticalIcon} size={15} strokeWidth={2.1} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+6px)] w-44 rounded-xl bg-[#1D1D25] border border-[#343440] shadow-[0_16px_40px_rgba(0,0,0,0.92)] py-1 z-40 animate-in fade-in zoom-in-95 duration-150"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      playRetroClick();
                      onCopyUrl(link.url);
                    }}
                    className="w-full px-3 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
                  >
                    <HugeiconsIcon icon={Copy01Icon} size={14} className="text-[#A5A5B5]" />
                    <span>Copy URL</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleNativeShare();
                    }}
                    className="w-full px-3 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
                  >
                    <HugeiconsIcon icon={Share01Icon} size={14} className="text-[#FF9500]" />
                    <span>Share Link</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      playRetroClick();
                      onShowIncognito(link);
                    }}
                    className="w-full px-3 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
                  >
                    <HugeiconsIcon icon={ViewOffSlashIcon} size={14} className="text-[#FF9500]" />
                    <span>Private Launch</span>
                  </button>

                  <div className="my-1 border-t border-white/[0.08]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      playRetroClick();
                      onDelete(link.id);
                    }}
                    className="w-full px-3 py-2 text-left text-xs text-red-400 hover:bg-red-500/15 flex items-center gap-2 cursor-pointer"
                  >
                    <HugeiconsIcon icon={Delete02Icon} size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MAIN AREA: Title, Description, #Tag Chips */}
        <div className="px-3.5 py-3.5 flex-1 flex flex-col min-w-0">
          <button
            type="button"
            onClick={() => {
              playRetroClick();
              onOpen(link);
            }}
            className="text-left focus:outline-none cursor-pointer"
          >
            <h3 className="font-title text-[15.5px] font-bold text-white leading-[1.3] line-clamp-2 break-words">
              {link.title}
            </h3>
          </button>

          {link.description && (
            <p className="text-[12.5px] text-[#A5A5B5] leading-[1.48] line-clamp-2 mt-1.5 break-words">
              {link.description}
            </p>
          )}

          {visibleTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {visibleTags.map((tag) => {
                const formattedTag = tag.startsWith('#') ? tag : `#${tag}`;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playRetroClick();
                      onTagClick(tag);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#1A1A21] hover:bg-[#23232D] border border-white/[0.11] font-code-mono text-[11.5px] font-medium text-zinc-200 leading-none truncate max-w-[170px] cursor-pointer transition-colors"
                  >
                    {formattedTag}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* BOTTOM AREA: Date + Orange Open Button */}
        <div className="px-3.5 py-2.5 border-t border-white/[0.07] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[12px] text-[#A5A5B5] min-w-0">
            <HugeiconsIcon
              icon={Clock01Icon}
              size={13}
              strokeWidth={1.9}
              className="shrink-0 text-[#8F8FA0]"
            />
            <span className="whitespace-nowrap truncate font-code-mono">{relativeDate}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              playRetroClick();
              onOpen(link);
            }}
            className="h-8.5 px-3.5 rounded-lg bg-[#FF9500] hover:bg-[#FFA31A] active:scale-95 text-[#08090D] font-title font-bold text-[12.5px] inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-[0_2px_10px_rgba(255,149,0,0.22)]"
          >
            <span>Open</span>
            <HugeiconsIcon icon={LinkSquare01Icon} size={13} strokeWidth={2.3} />
          </button>
        </div>
      </article>
    );
  }
);
