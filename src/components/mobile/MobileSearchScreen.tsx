import React, { useState, useEffect, useMemo, useRef } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  LessThanIcon,
  Search01Icon,
  Cancel01Icon,
  Clock01Icon,
  Globe02Icon,
  LinkSquare01Icon,
  Tag01Icon,
  CopyIcon,
  FavouriteIcon,
} from '@hugeicons/core-free-icons';
import { Category, LinkItem } from '../../types.ts';
import {
  extractDomain,
  formatCategoryName,
  getFaviconCandidates,
} from '../../utils/vaultLogic.ts';
import {
  extractPopularTags,
  filterMobileSearchLinks,
  loadMobileRecentSearches,
  pushRecentSearch,
  saveMobileRecentSearches,
} from '../../utils/mobileHelpers.ts';
import { playRetroClick } from '../../utils/sound.ts';
import { CategoryIcon } from '../CategoryIcon.tsx';

interface MobileSearchScreenProps {
  isOpen: boolean;
  links: LinkItem[];
  categories: Category[];
  initialQuery?: string;
  onClose: () => void;
  onOpenLink: (link: LinkItem) => void;
  onToggleFavorite: (id: string) => void;
  onCopyUrl: (url: string) => void;
  onApplyToHome?: (query: string) => void;
}

const SearchResultFavicon: React.FC<{ link: LinkItem }> = ({ link }) => {
  const [attempt, setAttempt] = useState(0);
  const candidates = useMemo(
    () => getFaviconCandidates(link.url, link.faviconUrl),
    [link.url, link.faviconUrl]
  );
  const src = candidates[attempt] || '';

  return (
    <div
      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border ${
        src ? 'bg-white border-zinc-200 dark:border-white/15' : 'bg-zinc-100 border-zinc-200 text-[#d97706] dark:bg-[#202027] dark:border-[#303039] dark:text-[#FF9500]'
      }`}
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setAttempt((prev) => prev + 1)}
          className="w-5 h-5 object-contain"
        />
      ) : (
        <HugeiconsIcon icon={Globe02Icon} size={17} />
      )}
    </div>
  );
};

export const MobileSearchScreen: React.FC<MobileSearchScreenProps> = ({
  isOpen,
  links,
  categories,
  initialQuery = '',
  onClose,
  onOpenLink,
  onToggleFavorite,
  onCopyUrl,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    loadMobileRecentSearches()
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const pushedHistoryRef = useRef(false);

  const handleClose = () => {
    if (pushedHistoryRef.current && window.history.state?.__linkhubMobileSearch) {
      pushedHistoryRef.current = false;
      window.history.back();
    }
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    setQuery(initialQuery);
    setSelectedCategory('all');
    setSelectedTag(null);
    setRecentSearches(loadMobileRecentSearches());
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, initialQuery]);

  // Support Android hardware / gesture back button cleanly when Search is open
  useEffect(() => {
    if (!isOpen) {
      pushedHistoryRef.current = false;
      return;
    }

    if (!window.history.state?.__linkhubMobileSearch) {
      try {
        window.history.pushState(
          { ...(window.history.state || {}), __linkhubMobileSearch: true },
          '',
          window.location.href
        );
        pushedHistoryRef.current = true;
      } catch {
        pushedHistoryRef.current = false;
      }
    } else {
      pushedHistoryRef.current = true;
    }

    const handlePopState = () => {
      if (pushedHistoryRef.current && !window.history.state?.__linkhubMobileSearch) {
        pushedHistoryRef.current = false;
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const popularTags = useMemo(() => extractPopularTags(links, 10), [links]);

  const results = useMemo(
    () => filterMobileSearchLinks(links, query, selectedCategory, selectedTag),
    [links, query, selectedCategory, selectedTag]
  );

  if (!isOpen) return null;

  const commitRecentSearch = (raw: string) => {
    const updated = pushRecentSearch(recentSearches, raw);
    setRecentSearches(updated);
    saveMobileRecentSearches(updated);
  };

  const handleClearRecent = () => {
    playRetroClick();
    setRecentSearches([]);
    saveMobileRecentSearches([]);
  };

  const handleOpenResult = (link: LinkItem) => {
    if (query.trim()) {
      commitRecentSearch(query);
    }
    playRetroClick();
    handleClose();
    onOpenLink(link);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search bookmarks"
      className="fixed inset-0 z-50 bg-[#F4F4F6] text-zinc-900 dark:bg-[#08090D] dark:text-white flex flex-col animate-in fade-in duration-150"
    >
      {/* Native Android Material 3 Integrated Search Bar Header */}
      <div className="px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-zinc-200 bg-white dark:border-white/[0.07] dark:bg-[#0B0C11] shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) commitRecentSearch(query);
          }}
          className="relative w-full h-12 flex items-center bg-zinc-100 border border-zinc-200 dark:bg-[#17171D] dark:border-[#2E2E38] focus-within:border-[#FF9500]/80 rounded-lg pl-1 pr-1.5 gap-1 transition-colors"
        >
          {/* Integrated Leading Android Back Button */}
          <button
            type="button"
            onClick={() => {
              playRetroClick();
              handleClose();
            }}
            aria-label="Back to home"
            className="w-10 h-10 rounded-lg text-zinc-700 hover:text-zinc-950 active:bg-zinc-200 dark:text-zinc-200 dark:hover:text-white dark:active:bg-white/[0.09] active:scale-95 flex items-center justify-center shrink-0 transition-all cursor-pointer touch-manipulation"
          >
            <HugeiconsIcon icon={LessThanIcon} size={20} strokeWidth={2.1} />
          </button>

          {/* Spacious Full-Width Search Input */}
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bookmarks, domains, tags..."
            aria-label="Search bookmarks input"
            className="w-full min-w-0 h-full bg-transparent pl-0.5 pr-1 text-[14.5px] text-zinc-900 placeholder:text-zinc-500 dark:text-white dark:placeholder:text-[#7E7E8E] outline-none caret-[#FF9500] [&::-webkit-search-cancel-button]:hidden"
          />

          {/* Trailing Action: Clear Button when typing, Subtle Search Indicator when empty */}
          {query ? (
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="w-9 h-9 rounded-lg text-zinc-600 hover:text-zinc-950 active:bg-zinc-200 dark:text-zinc-300 dark:hover:text-white dark:active:bg-white/[0.09] active:scale-95 flex items-center justify-center shrink-0 transition-all cursor-pointer touch-manipulation"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={17} strokeWidth={2.1} />
            </button>
          ) : (
            <span
              aria-hidden="true"
              className="w-9 h-9 flex items-center justify-center text-zinc-400 dark:text-[#6E6E7E] shrink-0 pointer-events-none"
            >
              <HugeiconsIcon icon={Search01Icon} size={18} strokeWidth={1.9} />
            </span>
          )}
        </form>
      </div>

      {/* Scrollable Filters + Results */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-3.5 py-3.5 space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {/* Category Filters */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E8E9E] px-0.5">
            Filter by Category
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { slug: 'all', label: 'All' },
              { slug: 'starred', label: 'Favorites' },
              ...categories.map((c) => ({
                slug: c.slug,
                label: formatCategoryName(c.name),
                icon: c.icon || c.slug,
              })),
            ].map((item) => {
              const active = selectedCategory === item.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    setSelectedCategory(item.slug);
                  }}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FF9500] border-[#FF9500] text-[#08090D] font-bold'
                      : 'bg-white border-zinc-200 text-zinc-700 dark:bg-[#17171D] dark:border-[#2C2C35] dark:text-zinc-200 font-medium'
                  }`}
                >
                  {'icon' in item && item.icon && (
                    <CategoryIcon
                      name={item.icon}
                      size={13}
                      className={active ? 'text-[#08090D]' : 'text-[#FF9500]'}
                    />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tag Filters */}
        {popularTags.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-zinc-500 dark:text-[#8E8E9E]">
                Tags
              </span>
              {selectedTag && (
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className="text-[11px] font-semibold text-[#d97706] dark:text-[#FF9500] cursor-pointer"
                >
                  Clear tag
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {popularTags.map((tag) => {
                const active = selectedTag?.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      setSelectedTag(active ? null : tag);
                    }}
                    className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11.5px] whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FF9500]/20 border-[#FF9500] text-[#b45309] dark:text-[#FF9500] font-semibold'
                        : 'bg-white border-zinc-200 text-zinc-700 dark:bg-[#17171D] dark:border-[#2C2C35] dark:text-[#C6C6D4]'
                    }`}
                  >
                    <HugeiconsIcon icon={Tag01Icon} size={11.5} />
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Recent Searches (Shown when query is empty) */}
        {!query.trim() && recentSearches.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-zinc-500 dark:text-[#8E8E9E]">
                Recent Searches
              </span>
              <button
                type="button"
                onClick={handleClearRecent}
                className="text-[11px] font-medium text-zinc-500 hover:text-zinc-950 dark:text-[#A5A5B5] dark:hover:text-white cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    setQuery(term);
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white border border-zinc-200 text-xs text-zinc-700 dark:bg-[#17171D] dark:border-[#2C2C35] dark:text-zinc-200 hover:border-[#FF9500]/50 cursor-pointer"
                >
                  <HugeiconsIcon icon={Clock01Icon} size={13} className="text-zinc-400 dark:text-[#8F8FA0]" />
                  <span>{term}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live Search Results */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-zinc-500 dark:text-[#8E8E9E]">
              {query.trim() || selectedCategory !== 'all' || selectedTag
                ? `Results (${results.length})`
                : `Quick Access (${Math.min(results.length, 12)})`}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="rounded-2xl bg-white border border-zinc-200 dark:bg-[#17171D] dark:border-[#2B2B35] p-6 text-center space-y-2">
              <div className="font-title text-sm font-bold text-zinc-900 dark:text-white">
                No matching bookmarks
              </div>
              <p className="text-xs text-zinc-500 dark:text-[#A5A5B5]">
                Try a different keyword or reset your category and tag filters.
              </p>
              {(query || selectedCategory !== 'all' || selectedTag) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('all');
                    setSelectedTag(null);
                  }}
                  className="mt-1 h-8 px-3.5 rounded-full bg-[#FF9500] text-[#08090D] text-xs font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {results.slice(0, 25).map((link) => {
                const cat = categories.find((c) => c.slug === link.categorySlug);
                const domain = extractDomain(link.url);
                return (
                  <div
                    key={link.id}
                    className="rounded-2xl bg-white border border-zinc-200 dark:bg-[#17171D] dark:border-[#2B2B35] p-3 flex items-center justify-between gap-2.5 shadow-xs dark:shadow-none"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenResult(link)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <SearchResultFavicon link={link} />
                      <div className="min-w-0 flex-1">
                        <div className="font-title text-[13.5px] font-bold text-zinc-900 dark:text-white truncate">
                          {link.title}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-[#A5A5B5] mt-0.5 min-w-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FF9500] shrink-0" />
                          <span className="truncate">
                            {cat ? formatCategoryName(cat.name) : 'General'}
                          </span>
                          <span aria-hidden="true" className="text-zinc-400 dark:text-[#5E5E6E]">
                            ·
                          </span>
                          <span className="font-mono truncate">{domain}</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          playRetroClick();
                          onToggleFavorite(link.id);
                        }}
                        aria-label={
                          link.isFavorite ? `Unfavorite ${link.title}` : `Favorite ${link.title}`
                        }
                        className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                          link.isFavorite ? 'text-[#FF9500]' : 'text-zinc-500 dark:text-[#A5A5B5]'
                        }`}
                      >
                        <HugeiconsIcon
                          icon={FavouriteIcon}
                          size={15.5}
                          strokeWidth={link.isFavorite ? 2.2 : 1.85}
                          className={link.isFavorite ? '[&_path]:fill-[#FF9500]' : ''}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playRetroClick();
                          onCopyUrl(link.url);
                        }}
                        aria-label={`Copy ${link.title} URL`}
                        className="w-8 h-8 rounded-full text-zinc-500 hover:text-zinc-950 dark:text-[#A5A5B5] dark:hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <HugeiconsIcon icon={CopyIcon} size={15} strokeWidth={1.85} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenResult(link)}
                        aria-label={`Open ${link.title}`}
                        className="h-8 px-2.5 rounded-lg bg-[#FF9500] text-[#08090D] font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Open</span>
                        <HugeiconsIcon icon={LinkSquare01Icon} size={11.5} strokeWidth={2.2} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
