import React, { useState, useRef, useEffect, useMemo } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  LayoutListIcon,
  CopyIcon,
  AnonymousIcon,
  QrCodeIcon,
  FavouriteIcon,
} from '@hugeicons/core-free-icons';
import {
  PiArrowSquareOutBold,
  PiGlobeHemisphereWestDuotone,
  PiPencilSimpleDuotone,
  PiTrashDuotone,
  PiClockDuotone,
} from 'react-icons/pi';
import { LinkItem, Category } from '../types.ts';
import {
  extractDomain,
  formatCategoryName,
  getDomainMonogram,
  getFaviconCandidates,
  shouldSkipLowResFavicon,
} from '../utils/vaultLogic.ts';
import {
  resolveImageObjectPositionClass,
  validateBookmarkImageUrl,
} from '../utils/thumbnailUtils.ts';
import { Card, CardBody, CardFooter } from './ui/Card.tsx';
import { CardSnowCap } from './CardSnowCap.tsx';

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
  onShareQr: (link: LinkItem) => void;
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
    onShareQr,
  }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const [faviconAttempt, setFaviconAttempt] = useState(0);
    const [faviconReady, setFaviconReady] = useState(false);
    const [isTinyFavicon, setIsTinyFavicon] = useState(false);
    const [imageStatus, setImageStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
    const [iceBroken, setIceBroken] = useState(false);
    const [breakKey, setBreakKey] = useState(0);
    const iceReformTimerRef = useRef<number | null>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const gridFaviconImgRef = useRef<HTMLImageElement>(null);
    const bannerImgRef = useRef<HTMLImageElement>(null);

    const clearIceTimer = () => {
      if (iceReformTimerRef.current !== null) {
        window.clearTimeout(iceReformTimerRef.current);
        iceReformTimerRef.current = null;
      }
    };

    const triggerIceBreak = (autoReformAfterMs?: number) => {
      clearIceTimer();
      setIceBroken((prev) => {
        if (!prev) {
          setBreakKey((k) => k + 1);
        }
        return true;
      });
      if (autoReformAfterMs) {
        iceReformTimerRef.current = window.setTimeout(() => {
          setIceBroken(false);
        }, autoReformAfterMs);
      }
    };

    const handleCardMouseLeave = () => {
      clearIceTimer();
      if (iceBroken) {
        iceReformTimerRef.current = window.setTimeout(() => {
          setIceBroken(false);
        }, 2600);
      }
    };

    useEffect(() => {
      return () => clearIceTimer();
    }, []);

    const domain = extractDomain(link.url);
    const monogram = useMemo(() => getDomainMonogram(domain), [domain]);

    const faviconCandidates = useMemo(
      () => getFaviconCandidates(link.url, link.faviconUrl),
      [link.url, link.faviconUrl]
    );
    const activeFaviconSrc = faviconCandidates[faviconAttempt] || '';

    const validImageUrl = useMemo(() => {
      const raw = (link.imageUrl || '').trim();
      if (!raw || raw.startsWith('https://encrypted.linkhub.vault')) return '';
      const check = validateBookmarkImageUrl(raw);
      return check.valid ? check.normalized : '';
    }, [link.imageUrl]);

    const objectPositionClass = useMemo(
      () => resolveImageObjectPositionClass(link.imagePosition),
      [link.imagePosition]
    );

    useEffect(() => {
      setFaviconAttempt(0);
      setFaviconReady(false);
      setIsTinyFavicon(false);
    }, [link.url, link.faviconUrl]);

    useEffect(() => {
      const img = gridFaviconImgRef.current;
      if (!img || !activeFaviconSrc) return;
      if (img.complete) {
        if (img.naturalWidth > 0) {
          const hasMore = faviconAttempt + 1 < faviconCandidates.length;
          if (shouldSkipLowResFavicon(activeFaviconSrc, img.naturalWidth, hasMore)) {
            setFaviconReady(false);
            setIsTinyFavicon(false);
            setFaviconAttempt((idx) => idx + 1);
            return;
          }
          setIsTinyFavicon(img.naturalWidth <= 20);
          setFaviconReady(true);
        } else {
          setFaviconReady(false);
          setIsTinyFavicon(false);
          setFaviconAttempt((idx) => idx + 1);
        }
      }
    }, [activeFaviconSrc, faviconAttempt, faviconCandidates.length]);

    useEffect(() => {
      if (!validImageUrl) {
        setImageStatus('idle');
        return;
      }
      setImageStatus('loading');
    }, [validImageUrl]);

    useEffect(() => {
      const img = bannerImgRef.current;
      if (!validImageUrl || !img) return;
      if (img.complete) {
        if (img.naturalWidth > 0) {
          setImageStatus('loaded');
        } else {
          setImageStatus('error');
        }
      }
    }, [validImageUrl]);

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
    const showImageHeader = Boolean(validImageUrl) && imageStatus !== 'error';

    const renderActionsPopover = (
      placement: 'up' | 'down' = 'down',
      bordered = false,
      overImage = false
    ) => (
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((prev) => !prev);
          }}
          className={
            bordered
              ? overImage
                ? 'w-8.5 h-8.5 rounded-lg bg-[#0d0e13]/78 hover:bg-[#191a22]/90 backdrop-blur-md border border-white/[0.18] hover:border-[#ff9000]/55 text-zinc-200 hover:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-[0_4px_12px_rgba(0,0,0,0.45)]'
                : 'w-8.5 h-8.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-600 dark:bg-[#19191e] dark:hover:bg-[#23232a] dark:border-white/[0.12] hover:border-[#ff9000]/50 dark:text-zinc-300 hover:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer shrink-0'
              : 'w-8 h-8 rounded-lg text-zinc-500 hover:bg-black/[0.06] dark:text-zinc-400 hover:text-[#ff9000] dark:hover:bg-white/[0.07] flex items-center justify-center transition-colors cursor-pointer'
          }
          title="Bookmark actions"
          aria-label={`More options for ${link.title}`}
          aria-expanded={menuOpen}
        >
          <HugeiconsIcon icon={LayoutListIcon} size={16} strokeWidth={1.85} />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className={`absolute right-0 ${
              placement === 'up' ? 'bottom-10' : 'top-10'
            } w-44 bg-white dark:bg-[#141418] border border-zinc-200 dark:border-white/[0.12] shadow-[0_18px_40px_rgba(15,23,42,0.16)] dark:shadow-[0_18px_46px_rgba(0,0,0,0.9)] rounded-lg py-1.5 z-40 animate-in fade-in zoom-in-95 duration-150`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onEdit(link);
              }}
              className="w-full px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.08] dark:hover:text-white flex items-center gap-2 cursor-pointer"
            >
              <PiPencilSimpleDuotone size={14} />
              <span>Edit Link</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onCopyUrl(link.url);
              }}
              className="w-full px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.08] dark:hover:text-white flex items-center gap-2 cursor-pointer"
            >
              <HugeiconsIcon icon={CopyIcon} size={14} strokeWidth={1.85} />
              <span>Copy URL</span>
            </button>
            <a
              href={link.url}
              role="menuitem"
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
              className="w-full px-3 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.08] dark:hover:text-white flex items-center gap-2 cursor-pointer"
            >
              <HugeiconsIcon icon={AnonymousIcon} size={14} strokeWidth={1.85} />
              <span>Private Launch</span>
            </a>
            <div className="my-1 border-t border-zinc-200/80 dark:border-white/[0.08]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onDelete(link.id);
              }}
              className="w-full px-3 py-1.5 text-left text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-500/15 dark:hover:text-red-300 flex items-center gap-2 cursor-pointer"
            >
              <PiTrashDuotone size={14} />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>
    );

    const renderGridFaviconTile = () => (
      <div
        className={`relative w-11 h-11 rounded-lg flex items-center justify-center shrink-0 overflow-hidden transition-all duration-150 ${
          activeFaviconSrc
            ? 'bg-[#F4F5F7] border border-zinc-200 dark:border-white/[0.2] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_6px_rgba(15,23,42,0.08)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_8px_rgba(0,0,0,0.35)] group-hover:border-[#ff9000]/65'
            : 'bg-zinc-100 border border-zinc-200 dark:bg-[#1A1B22] dark:border-white/[0.14] group-hover:border-[#ff9000]/55'
        }`}
      >
        {activeFaviconSrc ? (
          <>
            {!faviconReady && (
              <div
                aria-hidden="true"
                className="absolute inset-1.5 rounded-[5px] bg-black/[0.08] animate-pulse"
              />
            )}
            <img
              ref={gridFaviconImgRef}
              src={activeFaviconSrc}
              alt={`${domain} icon`}
              onLoad={(e) => {
                const nw = e.currentTarget.naturalWidth;
                const hasMore = faviconAttempt + 1 < faviconCandidates.length;
                if (shouldSkipLowResFavicon(activeFaviconSrc, nw, hasMore)) {
                  setFaviconReady(false);
                  setIsTinyFavicon(false);
                  setFaviconAttempt((idx) => idx + 1);
                  return;
                }
                setIsTinyFavicon(nw > 0 && nw <= 20);
                setFaviconReady(true);
              }}
              onError={() => {
                setFaviconReady(false);
                setIsTinyFavicon(false);
                setFaviconAttempt((idx) => idx + 1);
              }}
              className={`object-contain rounded-[4px] transition-opacity duration-150 ${
                faviconReady ? 'opacity-100' : 'opacity-0'
              } ${
                isTinyFavicon
                  ? 'w-5 h-5 [image-rendering:crisp-edges]'
                  : 'w-7 h-7'
              }`}
              loading="lazy"
              decoding="async"
            />
          </>
        ) : monogram ? (
          <span
            aria-hidden="true"
            className="font-title font-bold text-[17px] leading-none select-none"
            style={{ color: category?.color || '#ff9000' }}
          >
            {monogram}
          </span>
        ) : (
          <PiGlobeHemisphereWestDuotone size={20} className="text-[#ff9000]" />
        )}
      </div>
    );

    const renderGridActionsRow = (overImage: boolean) => {
      const btnClass = overImage
        ? 'w-8.5 h-8.5 rounded-lg bg-[#0d0e13]/78 hover:bg-[#191a22]/90 backdrop-blur-md border border-white/[0.18] hover:border-[#ff9000]/55 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-[0_4px_12px_rgba(0,0,0,0.45)]'
        : 'w-8.5 h-8.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 dark:bg-[#19191e] dark:hover:bg-[#23232a] dark:border-white/[0.12] hover:border-[#ff9000]/50 flex items-center justify-center transition-colors cursor-pointer shrink-0';

      return (
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(link.id);
            }}
            className={`${btnClass} ${
              overImage && link.isFavorite ? 'border-[#ff9000]/55 bg-[#231b0e]/85' : ''
            }`}
            title={link.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-label={
              link.isFavorite
                ? `Remove ${link.title} from favorites`
                : `Favorite ${link.title}`
            }
          >
            <HugeiconsIcon
              icon={FavouriteIcon}
              size={16}
              strokeWidth={link.isFavorite ? 2 : 1.85}
              className={
                link.isFavorite
                  ? 'text-[#ff9000] [&_path]:fill-[#ff9000]'
                  : overImage
                    ? 'text-zinc-200 hover:text-[#ff9000]'
                    : 'text-zinc-600 dark:text-zinc-200 hover:text-[#ff9000]'
              }
            />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(link);
            }}
            className={`${btnClass} ${
              overImage
                ? 'text-zinc-200 hover:text-[#ff9000]'
                : 'text-zinc-600 dark:text-zinc-200 hover:text-[#ff9000]'
            }`}
            title="Edit bookmark"
            aria-label={`Edit ${link.title}`}
          >
            <PiPencilSimpleDuotone size={15.5} />
          </button>

          {renderActionsPopover('down', true, overImage)}
        </div>
      );
    };

    // =========================================================================
    // LIST VIEW: Clean Horizontal Obsidian Glass Row (No Thumbnail Clutter)
    // =========================================================================
    if (viewMode === 'list') {
      return (
        <div
          onMouseEnter={() => triggerIceBreak()}
          onMouseLeave={handleCardMouseLeave}
          onPointerDown={() => triggerIceBreak(3200)}
          className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-white dark:bg-[#121215] border border-zinc-200 dark:border-white/[0.08] hover:border-[#ff9000]/60 shadow-[0_2px_10px_rgba(15,23,42,0.04)] dark:shadow-none rounded-lg transition-colors duration-150 overflow-visible"
        >
          <CardSnowCap isBroken={iceBroken} breakKey={breakKey} variant="list" seed={link.id} />
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-md bg-zinc-50 border border-zinc-200/80 dark:border-transparent dark:bg-white/[0.96] flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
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
                  className="font-title font-semibold text-[15px] text-zinc-950 dark:text-zinc-100 hover:text-[#c96e00] dark:hover:text-[#ff9000] tracking-[-0.01em] truncate transition-colors"
                >
                  {link.title}
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-medium text-[12px] text-zinc-700 dark:text-zinc-300 truncate">{domain}</span>
                <span className="font-sans inline-flex items-center gap-1.5 text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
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
                    className="text-[11px] font-medium px-2.5 py-1 rounded-[5px] bg-zinc-100 text-zinc-600 dark:bg-white/[0.06] hover:bg-[#ff9000]/18 dark:text-zinc-300 hover:text-[#c96e00] dark:hover:text-[#ff9000] transition-colors cursor-pointer"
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
              className="w-8 h-8 rounded-lg text-zinc-500 hover:bg-black/[0.06] dark:text-zinc-400 hover:text-[#ff9000] dark:hover:bg-white/[0.07] flex items-center justify-center transition-colors cursor-pointer"
              title={link.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              aria-label={
                link.isFavorite
                  ? `Remove ${link.title} from favorites`
                  : `Favorite ${link.title}`
              }
            >
              <HugeiconsIcon
                icon={FavouriteIcon}
                size={16}
                strokeWidth={link.isFavorite ? 2 : 1.85}
                className={link.isFavorite ? 'text-[#ff9000] [&_path]:fill-[#ff9000]' : ''}
              />
            </button>

            <button
              type="button"
              onClick={() => onOpen(link)}
              aria-label={`Open ${link.title}`}
              title={`Open ${domain}`}
              className="w-8 h-8 rounded-lg text-zinc-500 hover:bg-black/[0.06] dark:text-zinc-400 hover:text-[#ff9000] dark:hover:bg-white/[0.07] flex items-center justify-center transition-colors cursor-pointer"
            >
              <PiArrowSquareOutBold size={17} />
            </button>

            {renderActionsPopover('down')}
          </div>
        </div>
      );
    }

    // =========================================================================
    // GRID VIEW: Responsive Image Banner Card (with Clean Structured Fallback)
    // =========================================================================
    return (
      <Card
        data-testid={showImageHeader ? 'bookmark-image-card' : 'bookmark-standard-card'}
        onMouseEnter={() => triggerIceBreak()}
        onMouseLeave={handleCardMouseLeave}
        onPointerDown={() => triggerIceBreak(3200)}
        className={`group relative flex flex-col justify-between overflow-visible bg-white dark:bg-[#121215] border border-zinc-200 dark:border-white/[0.11] hover:border-[#ff9000]/65 shadow-[0_6px_20px_rgba(15,23,42,0.055)] hover:shadow-[0_12px_28px_rgba(15,23,42,0.1)] dark:shadow-none dark:hover:shadow-[0_14px_34px_rgba(0,0,0,0.65)] rounded-lg transition-shadow duration-150 ${
          menuOpen ? 'z-30' : 'z-0'
        }`}
      >
        <CardSnowCap isBroken={iceBroken} breakKey={breakKey} variant="card" seed={link.id} />
        {showImageHeader ? (
          /* Image Banner Header: clipped backdrop + unclipped top-left favicon & top-right action bar */
          <div className="relative h-[160px] lg:h-[168px] w-full shrink-0">
            <div className="absolute inset-0 overflow-hidden rounded-t-[7px] bg-zinc-200 dark:bg-[#0e0f14]">
              {imageStatus === 'loading' && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-zinc-200 dark:bg-[#1A1B22] animate-pulse"
                />
              )}
              <img
                ref={bannerImgRef}
                src={validImageUrl}
                alt={`${link.title} cover`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth > 0) {
                    setImageStatus('loaded');
                  } else {
                    setImageStatus('error');
                  }
                }}
                onError={() => setImageStatus('error')}
                className={`w-full h-full object-cover ${objectPositionClass} transition-opacity duration-200 ${
                  imageStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent via-50% to-white dark:from-[#0a0a0e]/45 dark:via-[#0a0a0e]/10 dark:to-[#121215]"
              />
            </div>

            <div className="relative z-20 flex items-start justify-end gap-2 p-3.5">
              {renderGridActionsRow(true)}
            </div>
          </div>
        ) : (
          /* Standard Structured Header Row when no image is provided or load fails */
          <div className="relative z-20 w-full px-4.5 py-4 border-b border-zinc-200/80 dark:border-white/[0.08]">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {renderGridFaviconTile()}

                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-mono text-[13px] font-medium text-zinc-900 dark:text-white truncate tracking-[-0.01em] leading-tight">
                    {domain}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1 min-w-0">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: category?.color || '#ff9000' }}
                    />
                    <span className="font-sans text-[12px] font-medium text-zinc-500 dark:text-zinc-400 truncate leading-none">
                      {categoryLabel}
                    </span>
                  </div>
                </div>
              </div>

              {renderGridActionsRow(false)}
            </div>
          </div>
        )}

        {/* Middle Content Body */}
        <CardBody
          className={`relative z-10 px-4.5 flex-1 flex flex-col justify-between ${
            showImageHeader ? 'pt-1.5 pb-4' : 'py-4'
          }`}
        >
          <div>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.preventDefault();
                onOpen(link);
              }}
              className="font-title font-semibold text-[15.5px] text-zinc-950 dark:text-zinc-100 hover:text-[#c96e00] dark:hover:text-[#ff9000] tracking-[-0.01em] line-clamp-2 leading-[1.35] transition-colors block"
              title={link.title}
            >
              {link.title}
            </a>

            {showImageHeader && (
              <div className="flex items-center gap-1.5 mt-1.5 min-w-0">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: category?.color || '#ff9000' }}
                />
                <span className="font-sans text-[12px] font-medium text-zinc-700 dark:text-zinc-300 truncate leading-none shrink-0 max-w-[48%]">
                  {categoryLabel}
                </span>
                <span className="text-zinc-400 dark:text-zinc-600 text-[11px] shrink-0" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-[11.5px] text-zinc-500 dark:text-zinc-400 truncate leading-none min-w-0">
                  {domain}
                </span>
              </div>
            )}

            {link.description && (
              <p className="font-sans text-[12.5px] text-zinc-600 dark:text-zinc-400 line-clamp-2 mt-2 leading-[1.52]">
                {link.description}
              </p>
            )}
          </div>

          {link.tags && link.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3.5">
              {link.tags.slice(0, 3).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick(tag)}
                  className="font-mono text-[11.5px] font-medium px-2.5 py-1 rounded-md bg-zinc-100 border border-zinc-200 text-zinc-700 dark:bg-[#16161b] hover:bg-[#ff9000]/15 dark:border-white/[0.12] hover:border-[#ff9000]/50 dark:text-zinc-300 hover:text-[#c96e00] dark:hover:text-[#ff9000] transition-colors cursor-pointer"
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

        {/* Footer Row */}
        <CardFooter className="relative z-10 border-t border-zinc-200/80 dark:border-white/[0.08] px-4.5 py-3 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-medium">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-zinc-500 dark:text-zinc-400">
              <PiClockDuotone size={13} className="text-zinc-400 dark:text-zinc-500" />
              {formatTimeAgo(link.createdAt)}
            </span>
            <span className="text-zinc-300 dark:text-zinc-600 select-none" aria-hidden="true">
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
              className="p-1 -m-1 rounded-md text-zinc-500 hover:bg-black/[0.06] dark:text-zinc-400 hover:text-[#ff9000] dark:hover:bg-white/[0.07] transition-colors cursor-pointer inline-flex items-center justify-center"
            >
              <HugeiconsIcon icon={AnonymousIcon} size={16} strokeWidth={1.85} />
            </a>
            <span className="text-zinc-300 dark:text-zinc-600 select-none" aria-hidden="true">
              •
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShareQr(link);
              }}
              title="Share bookmark via QR code"
              aria-label={`Share ${link.title} via QR code`}
              className="p-1 -m-1 rounded-md text-zinc-500 hover:bg-black/[0.06] dark:text-zinc-400 hover:text-[#ff9000] dark:hover:bg-white/[0.07] transition-colors cursor-pointer inline-flex items-center justify-center"
            >
              <HugeiconsIcon icon={QrCodeIcon} size={16} strokeWidth={1.85} />
            </button>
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
