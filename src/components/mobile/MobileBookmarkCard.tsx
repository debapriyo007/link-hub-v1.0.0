import React, { useState, useRef, useEffect, useMemo } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PiPencilSimpleDuotone } from 'react-icons/pi';
import {
  FavouriteIcon,
  MoreVerticalIcon,
  Clock01Icon,
  LinkSquare01Icon,
  CopyIcon,
  Share01Icon,
  Delete02Icon,
  Globe02Icon,
  AnonymousIcon,
  QrCodeIcon,
} from '@hugeicons/core-free-icons';
import { Category, LinkItem } from '../../types.ts';
import {
  extractDomain,
  formatCategoryName,
  getDomainMonogram,
  getFaviconCandidates,
  shouldSkipLowResFavicon,
} from '../../utils/vaultLogic.ts';
import { formatMobileRelativeDate } from '../../utils/mobileHelpers.ts';
import {
  resolveImageObjectPositionClass,
  validateBookmarkImageUrl,
} from '../../utils/thumbnailUtils.ts';
import { playRetroClick } from '../../utils/sound.ts';
import { CardSnowCap } from '../CardSnowCap.tsx';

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
  onShareQr: (link: LinkItem) => void;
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
    const faviconImgRef = useRef<HTMLImageElement>(null);
    const bannerImgRef = useRef<HTMLImageElement>(null);

    const clearIceTimer = () => {
      if (iceReformTimerRef.current !== null) {
        window.clearTimeout(iceReformTimerRef.current);
        iceReformTimerRef.current = null;
      }
    };

    const triggerIceBreak = (autoReformAfterMs = 3200) => {
      clearIceTimer();
      setIceBroken((prev) => {
        if (!prev) {
          setBreakKey((k) => k + 1);
        }
        return true;
      });
      if (autoReformAfterMs > 0) {
        iceReformTimerRef.current = window.setTimeout(() => {
          setIceBroken(false);
        }, autoReformAfterMs);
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
      const img = faviconImgRef.current;
      if (!img || !activeFaviconSrc) return;
      if (img.complete) {
        if (img.naturalWidth > 0) {
          const hasMore = faviconAttempt + 1 < faviconCandidates.length;
          if (shouldSkipLowResFavicon(activeFaviconSrc, img.naturalWidth, hasMore)) {
            setFaviconReady(false);
            setIsTinyFavicon(false);
            setFaviconAttempt((prev) => prev + 1);
            return;
          }
          setIsTinyFavicon(img.naturalWidth <= 20);
          setFaviconReady(true);
        } else {
          setFaviconReady(false);
          setIsTinyFavicon(false);
          setFaviconAttempt((prev) => prev + 1);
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
    const relativeDate = formatMobileRelativeDate(link.createdAt);
    const visibleTags = (link.tags || []).slice(0, 5);
    const showImageHeader = Boolean(validImageUrl) && imageStatus !== 'error';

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

    const renderFaviconBadge = () => (
      <div
        className={`relative w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden border transition-colors ${
          activeFaviconSrc
            ? 'bg-[#F4F5F7] border-zinc-200 dark:border-white/25'
            : 'bg-zinc-100 border-zinc-200 text-[#d97706] dark:bg-[#1D1D24] dark:border-white/[0.1] dark:text-[#FF9500]'
        }`}
      >
        {activeFaviconSrc ? (
          <>
            {!faviconReady && (
              <div
                aria-hidden="true"
                className="absolute inset-1 rounded-[4px] bg-black/[0.08] animate-pulse"
              />
            )}
            <img
              ref={faviconImgRef}
              src={activeFaviconSrc}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={(e) => {
                const nw = e.currentTarget.naturalWidth;
                const hasMore = faviconAttempt + 1 < faviconCandidates.length;
                if (shouldSkipLowResFavicon(activeFaviconSrc, nw, hasMore)) {
                  setFaviconReady(false);
                  setIsTinyFavicon(false);
                  setFaviconAttempt((prev) => prev + 1);
                  return;
                }
                setIsTinyFavicon(nw > 0 && nw <= 20);
                setFaviconReady(true);
              }}
              onError={() => {
                setFaviconReady(false);
                setIsTinyFavicon(false);
                setFaviconAttempt((prev) => prev + 1);
              }}
              className={`object-contain rounded-[4px] transition-opacity duration-150 ${
                faviconReady ? 'opacity-100' : 'opacity-0'
              } ${
                isTinyFavicon
                  ? 'w-5 h-5 [image-rendering:crisp-edges]'
                  : 'w-6 h-6'
              }`}
            />
          </>
        ) : monogram ? (
          <span
            aria-hidden="true"
            className="font-title font-bold text-[15px] leading-none select-none"
            style={{ color: category?.color || '#FF9500' }}
          >
            {monogram}
          </span>
        ) : (
          <HugeiconsIcon icon={Globe02Icon} size={18} strokeWidth={1.9} />
        )}
      </div>
    );

    const renderActionButtons = (overImage: boolean) => {
      const btnBase = overImage
        ? 'bg-[#0D0E13]/78 backdrop-blur-md border-white/[0.18] text-zinc-100 shadow-[0_4px_12px_rgba(0,0,0,0.45)]'
        : 'bg-zinc-100 border-zinc-200 text-zinc-700 dark:bg-[#1B1B22] dark:border-white/[0.1] dark:text-zinc-200';
      const favActive = overImage
        ? 'bg-[#261E11]/90 backdrop-blur-md border-[#FF9500]/60 text-[#FF9500] shadow-[0_4px_12px_rgba(0,0,0,0.45)]'
        : 'bg-[#FF9500]/15 border-[#FF9500]/45 text-[#d97706] dark:bg-[#231F18] dark:text-[#FF9500]';

      return (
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
              link.isFavorite ? favActive : `${btnBase} hover:text-[#FF9500]`
            }`}
          >
            <HugeiconsIcon
              icon={FavouriteIcon}
              size={15.5}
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
            className={`w-8.5 h-8.5 rounded-lg border ${btnBase} hover:text-[#FF9500] flex items-center justify-center transition-colors active:scale-90 cursor-pointer`}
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
                  ? 'bg-zinc-200 border-[#FF9500]/65 text-[#d97706] dark:bg-[#262630] dark:border-[#FF9500]/55 dark:text-[#FF9500]'
                  : `${btnBase} ${overImage ? 'hover:text-white' : 'hover:text-zinc-950 dark:hover:text-white'}`
              }`}
            >
              <HugeiconsIcon icon={MoreVerticalIcon} size={15} strokeWidth={2.1} />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+6px)] w-44 rounded-xl bg-white border border-zinc-200 shadow-[0_16px_40px_rgba(15,23,42,0.16)] dark:bg-[#1D1D25] dark:border-[#343440] dark:shadow-[0_16px_40px_rgba(0,0,0,0.92)] py-1 z-40 animate-in fade-in zoom-in-95 duration-150"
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
                  className="w-full px-3 py-2 text-left text-xs text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
                >
                  <HugeiconsIcon icon={CopyIcon} size={14} strokeWidth={1.85} />
                  <span>Copy URL</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleNativeShare();
                  }}
                  className="w-full px-3 py-2 text-left text-xs text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
                >
                  <HugeiconsIcon icon={Share01Icon} size={14} />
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
                  className="w-full px-3 py-2 text-left text-xs text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
                >
                  <HugeiconsIcon icon={AnonymousIcon} size={14} strokeWidth={1.85} />
                  <span>Private Launch</span>
                </button>

                <div className="my-1 border-t border-zinc-200 dark:border-white/[0.08]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    playRetroClick();
                    onDelete(link.id);
                  }}
                  className="w-full px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15 flex items-center gap-2 cursor-pointer"
                >
                  <HugeiconsIcon icon={Delete02Icon} size={14} />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>
      );
    };

    return (
      <article
        data-testid={showImageHeader ? 'bookmark-image-card' : 'bookmark-standard-card'}
        onMouseEnter={() => triggerIceBreak(0)}
        onMouseLeave={() => {
          clearIceTimer();
          if (iceBroken) {
            iceReformTimerRef.current = window.setTimeout(() => {
              setIceBroken(false);
            }, 2600);
          }
        }}
        onPointerDown={() => triggerIceBreak(3200)}
        className={`relative flex flex-col rounded-[16px] overflow-visible bg-white border border-zinc-200/90 shadow-xs dark:shadow-none dark:bg-[#141418] dark:border-white/[0.09] transition-colors active:border-[#FF9500]/55 min-w-0 ${
          menuOpen ? 'z-30' : 'z-0'
        }`}
      >
        <CardSnowCap isBroken={iceBroken} breakKey={breakKey} variant="mobile" seed={link.id} />
        {showImageHeader ? (
          /* TOP IMAGE BANNER: Edge-to-edge clipped backdrop + unclipped overlaid controls */
          <div className="relative h-[168px] min-[375px]:h-[176px] w-full shrink-0">
            <div className="absolute inset-0 overflow-hidden rounded-t-[15px] bg-zinc-200 dark:bg-[#101014]">
              {imageStatus === 'loading' && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-zinc-200 dark:bg-[#1B1B22] animate-pulse"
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
              {/* Top legibility scrim + bottom card surface blend */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent via-50% to-white dark:from-[#0a0a0e]/42 dark:via-[#0a0a0e]/6 dark:to-[#141418]"
              />
            </div>

            <div className="relative z-20 flex items-start justify-end gap-2 p-3">
              {renderActionButtons(true)}
            </div>
          </div>
        ) : (
          /* STANDARD HEADER: Clean favicon + domain + category + actions */
          <div className="px-3.5 py-3 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {renderFaviconBadge()}

              <div className="min-w-0 flex-1">
                <div className="font-code-mono text-[13px] font-medium text-zinc-900 dark:text-white leading-tight tracking-[-0.01em] truncate">
                  {domain}
                </div>
                <div className="flex items-center gap-1.5 mt-1 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-[7px] h-[7px] rounded-full shrink-0"
                    style={{ backgroundColor: category?.color || '#FF9500' }}
                  />
                  <span className="text-[11.5px] font-medium text-zinc-500 dark:text-[#A5A5B5] leading-none truncate">
                    {categoryLabel}
                  </span>
                </div>
              </div>
            </div>

            {renderActionButtons(false)}
          </div>
        )}

        {/* MAIN AREA: Title, Category & Domain (for image cards), Description, #Tag Chips */}
        <div
          className={`px-3.5 flex-1 flex flex-col min-w-0 ${
            showImageHeader ? 'pt-1.5 pb-3.5' : 'py-3.5'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              playRetroClick();
              onOpen(link);
            }}
            className="text-left focus:outline-none cursor-pointer"
          >
            <h3 className="font-title text-[15.5px] font-bold text-zinc-950 dark:text-white leading-[1.32] line-clamp-2 break-words">
              {link.title}
            </h3>
          </button>

          {showImageHeader && (
            <div className="flex items-center gap-1.5 mt-1.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-[7px] h-[7px] rounded-full shrink-0"
                style={{ backgroundColor: category?.color || '#FF9500' }}
              />
              <span className="text-[12px] font-medium text-zinc-700 dark:text-zinc-300 leading-none truncate shrink-0 max-w-[48%]">
                {categoryLabel}
              </span>
              <span aria-hidden="true" className="text-zinc-400 dark:text-zinc-600 text-[11px] shrink-0">
                ·
              </span>
              <span className="font-code-mono text-[11.5px] text-zinc-500 dark:text-[#8F8FA2] leading-none truncate min-w-0">
                {domain}
              </span>
            </div>
          )}

          {link.description && (
            <p className="text-[12.5px] text-zinc-600 dark:text-[#A5A5B5] leading-[1.48] line-clamp-2 mt-2 break-words">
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
                    className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-700 dark:bg-[#1A1A21] dark:hover:bg-[#23232D] dark:border-white/[0.11] font-code-mono text-[11.5px] font-medium dark:text-zinc-200 leading-none truncate max-w-[170px] cursor-pointer transition-colors"
                  >
                    {formattedTag}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* BOTTOM AREA: Date + Privacy Indicator + Orange Open Button */}
        <div className="px-3.5 py-2.5 border-t border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12px] text-zinc-500 dark:text-[#A5A5B5] min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <HugeiconsIcon
                icon={Clock01Icon}
                size={13}
                strokeWidth={1.9}
                className="shrink-0 text-zinc-400 dark:text-[#8F8FA0]"
              />
              <span className="whitespace-nowrap truncate font-code-mono">{relativeDate}</span>
            </div>
            <span className="text-zinc-300 dark:text-zinc-600 select-none shrink-0" aria-hidden="true">
              •
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playRetroClick();
                onShowIncognito(link);
              }}
              title="Open in Private / Incognito tab"
              aria-label={`Private launch ${link.title}`}
              className="p-1 -m-1 rounded-md text-zinc-500 hover:text-[#d97706] hover:bg-zinc-100 dark:text-[#8F8FA0] dark:hover:text-[#FF9500] dark:hover:bg-white/[0.06] transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
            >
              <HugeiconsIcon icon={AnonymousIcon} size={15} strokeWidth={1.85} />
            </button>
            <span className="text-zinc-300 dark:text-zinc-600 select-none shrink-0" aria-hidden="true">
              •
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playRetroClick();
                onShareQr(link);
              }}
              title="Share bookmark via QR code"
              aria-label={`Share ${link.title} via QR code`}
              className="p-1 -m-1 rounded-md text-zinc-500 hover:text-[#d97706] hover:bg-zinc-100 dark:text-[#8F8FA0] dark:hover:text-[#FF9500] dark:hover:bg-white/[0.06] transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
            >
              <HugeiconsIcon icon={QrCodeIcon} size={15} strokeWidth={1.85} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playRetroClick();
              onOpen(link);
            }}
            aria-label={`Open ${link.title}`}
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
