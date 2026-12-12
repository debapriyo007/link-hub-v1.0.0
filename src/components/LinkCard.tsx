import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  PiStarDuotone,
  PiStarFill,
  PiCopyDuotone,
  PiArrowSquareOutBold,
  PiBookmarkSimpleDuotone,
  PiGlobeHemisphereWestDuotone,
  PiPencilSimpleDuotone,
  PiTrashDuotone,
  PiClockDuotone,
} from 'react-icons/pi';
import { LinkItem, Category } from '../types.ts';
import { extractDomain, formatCategoryName, getFaviconCandidates } from '../utils/vaultLogic.ts';
import { Card, CardBody, CardFooter } from './ui/Card.tsx';
import { IncognitoIcon } from './ui/IncognitoIcon.tsx';

interface LinkCardProps {
  link: LinkItem;
  category?: Category;
  isPrivateCategory?: boolean;
  viewMode?: 'grid' | 'list';
  onOpen: (link: LinkItem) => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (link: LinkItem) => void;
  onDelete: (id: string) => void;
  onTagClick: (tag: string) => void;
  onCopyUrl: (url: string) => void;
  onShowIncognito: (link: LinkItem) => void;
}

export const LinkCard: React.FC<LinkCardProps> = React.memo(
  ({
    link,
    category,
    viewMode = 'grid',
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

    const domain = extractDomain(link.url);

    const faviconCandidates = useMemo(
      () => getFaviconCandidates(link.url, link.faviconUrl),
      [link.url, link.faviconUrl]
    );
    const activeFaviconSrc = faviconCandidates[faviconAttempt] || '';

    useEffect(() => {
      setFaviconAttempt(0);
    }, [link.url, link.faviconUrl]);

    useEffect(() => {
      const handleClickOutside = (e: MouseEvent) => {
        if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
          setMenuOpen(false);
        }
      };
      if (menuOpen) {
        window.addEventListener('mousedown', handleClickOutside);
      }
      return () => window.removeEventListener('mousedown', handleClickOutside);
    }, [menuOpen]);

    const formatTimeAgo = (timestamp: number) => {
      const diffHours = (Date.now() - timestamp) / (1000 * 60 * 60);
      if (diffHours < 24) return 'Today';
      const days = Math.floor(diffHours / 24);
      if (days === 1) return 'Yesterday';
      return `${days}d ago`;
    };

    const categoryLabel = category ? formatCategoryName(category.name) : 'General';

    const renderActionsPopover = (placement: 'up' | 'down' = 'down', bordered = false) => (
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((prev) => !prev);
          }}
          className={
            bordered
              ? 'w-8.5 h-8.5 rounded-lg bg-[#19191e] hover:bg-[#23232a] border border-white/[0.12] hover:border-[#ff9000]/50 text-zinc-300 hover:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer shrink-0'
              : 'w-8 h-8 rounded-lg text-zinc-400 hover:text-[#ff9000] hover:bg-white/[0.07] flex items-center justify-center transition-colors cursor-pointer'
          }
          title="Bookmark actions"
          aria-label={`More options for ${link.title}`}
          aria-expanded={menuOpen}
        >
          <PiBookmarkSimpleDuotone size={16} />
        </button>

        {menuOpen && (
          <div
            className={`absolute right-0 ${
              placement === 'up' ? 'bottom-10' : 'top-10'
            } w-44 bg-[#141418] border border-white/[0.12] shadow-[0_18px_46px_rgba(0,0,0,0.9)] rounded-lg py-1.5 z-40 animate-in fade-in zoom-in-95 duration-150`}
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onEdit(link);
              }}
              className="w-full px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-white/[0.08] hover:text-white flex items-center gap-2 cursor-pointer"
            >
              <PiPencilSimpleDuotone size={14} className="text-[#ff9000]" />
              <span>Edit Link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onCopyUrl(link.url);
              }}
              className="w-full px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-white/[0.08] hover:text-white flex items-center gap-2 cursor-pointer"
            >
              <PiCopyDuotone size={14} />
              <span>Copy URL</span>
            </button>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setMenuOpen(false);
                onShowIncognito(link);
              }}
              title="Open in Private / Incognito tab"
              className="w-full px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-white/[0.08] hover:text-white flex items-center gap-2 cursor-pointer"
            >
              <IncognitoIcon size={14} className="text-[#ff9000]" />
              <span>Private Launch</span>
            </a>
            <div className="my-1 border-t border-white/[0.08]" />
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onDelete(link.id);
              }}
              className="w-full px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/15 hover:text-red-300 flex items-center gap-2 cursor-pointer"
            >
              <PiTrashDuotone size={14} />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>
    );

    // =========================================================================
    // LIST VIEW: Clean Horizontal Obsidian Glass Row (No Thumbnail Clutter)
    // =========================================================================
    if (viewMode === 'list') {
      return (
        <div className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-[#121215]/78 backdrop-blur-md border border-white/[0.08] hover:border-[#ff9000]/50 rounded-lg transition-all duration-150">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-md bg-white/[0.96] flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
              {activeFaviconSrc ? (
                <img
                  src={activeFaviconSrc}
                  alt={`${domain} icon`}
                  onError={() => setFaviconAttempt((idx) => idx + 1)}
                  className="w-6 h-6 object-contain"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <PiGlobeHemisphereWestDuotone size={19} className="text-[#131116]" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpen(link);
                  }}
                  className="font-title font-semibold text-[15px] text-zinc-100 hover:text-[#ff9000] tracking-[-0.01em] truncate transition-colors"
                >
                  {link.title}
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-0.5 text-xs text-zinc-400">
                <span className="font-medium text-[12px] text-zinc-300 truncate">{domain}</span>
                <span className="font-sans inline-flex items-center gap-1.5 text-[12px] font-medium text-zinc-400">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: category?.color || '#ff9000' }}
                  />
                  <span>{categoryLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                  <PiClockDuotone size={12.5} />
                  {formatTimeAgo(link.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            {link.tags && link.tags.length > 0 && (
              <div className="hidden lg:flex items-center gap-1.5 mr-1">
                {link.tags.slice(0, 2).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onTagClick(tag)}
                    className="text-[11px] font-medium px-2.5 py-1 rounded-[5px] bg-white/[0.06] hover:bg-[#ff9000]/18 text-zinc-300 hover:text-[#ff9000] transition-colors cursor-pointer"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(link.id);
              }}
              className="w-8 h-8 rounded-lg text-zinc-400 hover:text-[#ff9000] hover:bg-white/[0.07] flex items-center justify-center transition-colors cursor-pointer"
              title={link.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              aria-label={
                link.isFavorite
                  ? `Remove ${link.title} from favorites`
                  : `Favorite ${link.title}`
              }
            >
              {link.isFavorite ? (
                <PiStarFill size={16} className="text-[#ff9000]" />
              ) : (
                <PiStarDuotone size={16} />
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpen(link)}
              aria-label={`Open ${link.title}`}
              title={`Open ${domain}`}
              className="w-8 h-8 rounded-lg text-zinc-400 hover:text-[#ff9000] hover:bg-white/[0.07] flex items-center justify-center transition-colors cursor-pointer"
            >
              <PiArrowSquareOutBold size={17} />
            </button>

            {renderActionsPopover('down')}
          </div>
        </div>
      );
    }

    // =========================================================================
    // GRID VIEW: 3-Section Structured Black & Yellow Card Matching Reference
    // =========================================================================
    return (
      <Card className="group relative flex flex-col justify-between overflow-visible bg-[#121215]/78 backdrop-blur-md border border-white/[0.11] hover:border-[#ff9000]/55 hover:shadow-[0_14px_34px_rgba(0,0,0,0.65)] rounded-lg transition-all duration-150">
        {/* Section 1: Top Header Row with Hairline Bottom Divider */}
        <div className="relative z-20 w-full px-4.5 py-4 border-b border-white/[0.08]">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {/* Double-Framed Favicon Badge */}
              <div className="w-11 h-11 rounded-lg bg-[#19191e] border border-white/[0.1] p-1.5 flex items-center justify-center shrink-0">
                <div className="w-full h-full rounded-[5px] bg-white flex items-center justify-center overflow-hidden p-0.5">
                  {activeFaviconSrc ? (
                    <img
                      src={activeFaviconSrc}
                      alt={`${domain} icon`}
                      onError={() => setFaviconAttempt((idx) => idx + 1)}
                      className="w-5.5 h-5.5 object-contain"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <PiGlobeHemisphereWestDuotone size={18} className="text-[#121215]" />
                  )}
                </div>
              </div>

              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-mono text-[13px] font-medium text-white truncate tracking-[-0.01em] leading-tight">
                  {domain}
                </span>
                <div className="flex items-center gap-1.5 mt-1 min-w-0">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: category?.color || '#ff9000' }}
                  />
                  <span className="font-sans text-[12px] font-medium text-zinc-400 truncate leading-none">
                    {categoryLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Top-Right Three Bordered Square Action Buttons (Preserving Existing Icons) */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(link.id);
                }}
                className="w-8.5 h-8.5 rounded-lg bg-[#19191e] hover:bg-[#23232a] border border-white/[0.12] hover:border-[#ff9000]/50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title={link.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                aria-label={
                  link.isFavorite
                    ? `Remove ${link.title} from favorites`
                    : `Favorite ${link.title}`
                }
              >
                {link.isFavorite ? (
                  <PiStarFill size={16} className="text-[#ff9000]" />
                ) : (
                  <PiStarDuotone size={16} className="text-zinc-300 hover:text-[#ff9000]" />
                )}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(link);
                }}
                className="w-8.5 h-8.5 rounded-lg bg-[#19191e] hover:bg-[#23232a] border border-white/[0.12] hover:border-[#ff9000]/50 text-zinc-300 hover:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Edit bookmark"
                aria-label={`Edit ${link.title}`}
              >
                <PiPencilSimpleDuotone size={15.5} />
              </button>

              {renderActionsPopover('down', true)}
            </div>
          </div>
        </div>

        {/* Section 2: Middle Content Body */}
        <CardBody className="relative z-10 px-4.5 py-4 flex-1 flex flex-col justify-between">
          <div>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.preventDefault();
                onOpen(link);
              }}
              className="font-title font-semibold text-[15.5px] text-zinc-100 hover:text-[#ff9000] tracking-[-0.01em] line-clamp-2 leading-[1.35] transition-colors block"
              title={link.title}
            >
              {link.title}
            </a>

            {link.description && (
              <p className="font-sans text-[12.5px] text-zinc-400 line-clamp-2 mt-1.5 leading-[1.55]">
                {link.description}
              </p>
            )}
          </div>

          {link.tags && link.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {link.tags.slice(0, 3).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick(tag)}
                  className="font-mono text-[11.5px] font-medium px-2.5 py-1 rounded-md bg-[#16161b] hover:bg-[#ff9000]/15 border border-white/[0.12] hover:border-[#ff9000]/50 text-zinc-300 hover:text-[#ff9000] transition-colors cursor-pointer"
                >
                  #{tag}
                </button>
              ))}
              {link.tags.length > 3 && (
                <span className="text-[11px] font-mono text-zinc-500 self-center pl-0.5">
                  +{link.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </CardBody>

        {/* Section 3: Footer Row with Hairline Top Divider + Compact Solid Yellow OPEN CTA */}
        <CardFooter className="relative z-10 border-t border-white/[0.08] px-4.5 py-3 flex items-center justify-between text-xs text-zinc-400 font-medium">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[12px] text-zinc-400">
              {formatTimeAgo(link.createdAt)}
            </span>
            <span className="text-zinc-600 select-none" aria-hidden="true">
              •
            </span>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onShowIncognito(link);
              }}
              title="Open in Private / Incognito tab"
              aria-label={`Private launch ${link.title}`}
              className="p-1 -m-1 rounded-md text-zinc-400 hover:text-[#ff9000] hover:bg-white/[0.07] transition-colors cursor-pointer inline-flex items-center justify-center"
            >
              <IncognitoIcon size={16} />
            </a>
          </div>

          <button
            type="button"
            onClick={() => onOpen(link)}
            aria-label={`Open ${link.title}`}
            title={`Open ${domain}`}
            className="h-7.5 px-3 rounded-md bg-[#ff9000] hover:bg-[#ffa31a] active:scale-[0.98] text-black font-title font-semibold text-[12.5px] tracking-normal inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <span>Open</span>
            <PiArrowSquareOutBold size={13.5} />
          </button>
        </CardFooter>
      </Card>
    );
  }
);
