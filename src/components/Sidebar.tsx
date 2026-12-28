import React, {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
} from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AddCircleIcon,
  Home08Icon,
  QrCodeIcon,
  PanelRightOpenIcon,
} from '@hugeicons/core-free-icons';
import {
  PiPlusBold,
  PiCaretRightBold,
  PiArrowUpRightBold,
  PiGlobeHemisphereWestDuotone,
  PiGearSixDuotone,
  PiPencilSimpleDuotone,
  PiTrashDuotone,
  PiXBold,
  PiSignOutDuotone,
  PiCameraDuotone,
  PiSlidersHorizontalDuotone,
  PiFolderOpenBold,
  PiFolderOpenFill,
  PiHeartBold,
  PiHeartFill,
  PiClockCounterClockwiseBold,
  PiClockCounterClockwiseFill,
} from 'react-icons/pi';
import { Category, LinkItem, UserProfile } from '../types.ts';
import { CategorySubfolder } from '../utils/dashboardMetrics.ts';
import {
  extractDomain,
  formatCategoryName,
  getFaviconCandidates,
} from '../utils/vaultLogic.ts';
import { compressAvatarFile, getUserInitials } from '../utils/avatarUtils.ts';
import { playRetroClick } from '../utils/sound.ts';
import { NavbarFairyLights } from './NavbarFairyLights.tsx';
import {
  SIDEBAR_COMPACT_WIDTH,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_EXPANDED_WIDTH,
  computeSidebarDragState,
  computeSidebarIndicatorGeometry,
  getActiveSidebarTabKey,
} from '../utils/sidebarResize.ts';
import { LinkHubLogo, LinkHubCompactLogo } from './LinkHubLogo.tsx';
import { CategoryIcon } from './CategoryIcon.tsx';

export type SidebarNavSection = 'dashboard' | 'all' | 'starred' | 'recent';

const DashboardHomeIcon: React.FC<{ size?: number; className?: string; active?: boolean }> = ({
  size = 18,
  className,
  active = false,
}) => (
  <span className={`relative inline-flex items-center justify-center shrink-0 ${className || ''}`}>
    {active && (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
      >
        <path
          d="M4 8.99957L8.13497 4.97135C9.98167 3.3235 10.905 2.49957 12 2.49957C13.095 2.49957 14.0183 3.3235 15.865 4.97135L20 8.99957V14.5004C20 17.8002 20 19.4501 18.9749 20.4753C17.9497 21.5004 16.2998 21.5004 13 21.5004H11C7.70017 21.5004 6.05025 21.5004 5.02513 20.4753C4 19.4501 4 17.8002 4 14.5004V8.99957Z"
          fill="currentColor"
          fillOpacity={0.32}
        />
      </svg>
    )}
    <HugeiconsIcon
      icon={Home08Icon}
      size={size}
      strokeWidth={1.9}
      className="relative"
    />
  </span>
);

const SidebarAllLinksIcon: React.FC<{ size?: number; className?: string; active?: boolean }> = ({
  size = 18,
  className,
  active = false,
}) =>
  active ? (
    <PiFolderOpenFill size={size} className={className} />
  ) : (
    <PiFolderOpenBold size={size} className={className} />
  );

const SidebarFavoriteIcon: React.FC<{ size?: number; className?: string; active?: boolean }> = ({
  size = 18,
  className,
  active = false,
}) =>
  active ? (
    <PiHeartFill size={size} className={className} />
  ) : (
    <PiHeartBold size={size} className={className} />
  );

const SidebarRecentIcon: React.FC<{ size?: number; className?: string; active?: boolean }> = ({
  size = 18,
  className,
  active = false,
}) =>
  active ? (
    <PiClockCounterClockwiseFill size={size} className={className} />
  ) : (
    <PiClockCounterClockwiseBold size={size} className={className} />
  );

const SidebarLinkFavicon: React.FC<{ link: LinkItem }> = React.memo(({ link }) => {
  const [attempt, setAttempt] = useState(0);
  const candidates = useMemo(
    () => getFaviconCandidates(link.url, link.faviconUrl),
    [link.url, link.faviconUrl]
  );
  const src = candidates[attempt] || '';

  useEffect(() => {
    setAttempt(0);
  }, [link.url, link.faviconUrl]);

  return (
    <span className="w-[20px] h-[20px] rounded-[5px] bg-white border border-zinc-200 dark:border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-4 h-4 object-contain"
          onError={() => setAttempt((prev) => prev + 1)}
        />
      ) : (
        <PiGlobeHemisphereWestDuotone size={13} className="text-zinc-700" />
      )}
    </span>
  );
});

interface SidebarNavPanelProps {
  compact: boolean;
  isDrawer: boolean;
  isResizing: boolean;
  sidebarWidth: number;
  categories: Category[];
  linksByCategory: Record<string, LinkItem[]>;
  activeCategory: string;
  activeNavSection: SidebarNavSection;
  isSettingsOpen: boolean;
  categoryCounts: Record<string, number>;
  totalLinksCount: number;
  starredCount: number;
  unlockedPrivateSlugs: Set<string>;
  expandedSlugs: Set<string>;
  onSelectNavSection: (section: SidebarNavSection) => void;
  onSelectCategory: (slug: string) => void;
  onCloseMobile: () => void;
  onNewCategory: () => void;
  onToggleExpand: (cat: Category, isPrivateUnlocked: boolean, e: React.MouseEvent) => void;
  onShareCategoryQr: (cat: Category) => void;
  onEditCategory: (cat: Category) => void;
  onDeleteCategory: (cat: Category) => void;
  onOpenLink: (link: LinkItem) => void;
  onAddLinkInCategory: (categorySlug: string) => void;
}

interface IndicatorState {
  top: number;
  left: number;
  width: number;
  height: number;
  visible: boolean;
  instant: boolean;
  clipPath: string;
}

const SidebarNavPanel: React.FC<SidebarNavPanelProps> = React.memo(
  ({
    compact,
    isDrawer,
    isResizing,
    sidebarWidth,
    categories,
    linksByCategory,
    activeCategory,
    activeNavSection,
    isSettingsOpen,
    categoryCounts,
    totalLinksCount,
    starredCount,
    unlockedPrivateSlugs,
    expandedSlugs,
    onSelectNavSection,
    onSelectCategory,
    onCloseMobile,
    onNewCategory,
    onToggleExpand,
    onShareCategoryQr,
    onEditCategory,
    onDeleteCategory,
    onOpenLink,
    onAddLinkInCategory,
  }) => {
    const activeTabKey = useMemo(
      () =>
        getActiveSidebarTabKey({
          isSettingsOpen,
          activeCategory,
          activeNavSection,
        }),
      [isSettingsOpen, activeCategory, activeNavSection]
    );

    const navRegionRef = useRef<HTMLDivElement>(null);
    const categoriesScrollRef = useRef<HTMLDivElement>(null);
    const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
    const prevTabKeyRef = useRef<string | null>(null);
    const hasMeasuredRef = useRef(false);

    const [indicator, setIndicator] = useState<IndicatorState>({
      top: 0,
      left: 0,
      width: 0,
      height: 0,
      visible: false,
      instant: true,
      clipPath: 'none',
    });

    const registerItemRef = useCallback((key: string) => {
      return (node: HTMLElement | null) => {
        if (node) {
          itemRefs.current.set(key, node);
        } else {
          itemRefs.current.delete(key);
        }
      };
    }, []);

    const measureIndicator = useCallback(
      (instant: boolean) => {
        const region = navRegionRef.current;
        if (!region || !activeTabKey) {
          setIndicator((prev) => (prev.visible ? { ...prev, visible: false, instant } : prev));
          return;
        }

        const targetEl = itemRefs.current.get(activeTabKey);
        if (!targetEl) {
          setIndicator((prev) => (prev.visible ? { ...prev, visible: false, instant } : prev));
          return;
        }

        const regionRect = region.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        if (regionRect.width === 0 || targetRect.width === 0 || targetRect.height === 0) {
          return;
        }

        const isCategoryItem = activeTabKey.startsWith('cat:');
        const scrollRect = isCategoryItem
          ? categoriesScrollRef.current?.getBoundingClientRect() ?? null
          : null;

        const nextGeom = computeSidebarIndicatorGeometry({
          regionRect,
          targetRect,
          scrollRect,
          isInsideScrollContainer: isCategoryItem,
        });

        setIndicator((prev) => {
          if (
            prev.visible === nextGeom.visible &&
            Math.abs(prev.top - nextGeom.top) < 0.25 &&
            Math.abs(prev.left - nextGeom.left) < 0.25 &&
            Math.abs(prev.width - nextGeom.width) < 0.25 &&
            Math.abs(prev.height - nextGeom.height) < 0.25 &&
            prev.clipPath === nextGeom.clipPath
          ) {
            return prev;
          }
          return {
            top: nextGeom.top,
            left: nextGeom.left,
            width: nextGeom.width,
            height: nextGeom.height,
            visible: nextGeom.visible,
            instant,
            clipPath: nextGeom.clipPath,
          };
        });
      },
      [activeTabKey]
    );

    // Animate smoothly when the active sidebar tab changes; snap immediately on initial mount or layout shifts
    useLayoutEffect(() => {
      const tabChanged = prevTabKeyRef.current !== activeTabKey;
      const shouldAnimate = Boolean(
        tabChanged && hasMeasuredRef.current && prevTabKeyRef.current !== null
      );
      prevTabKeyRef.current = activeTabKey;
      hasMeasuredRef.current = true;
      measureIndicator(!shouldAnimate);
    }, [
      activeTabKey,
      compact,
      sidebarWidth,
      isResizing,
      categories.length,
      expandedSlugs,
      measureIndicator,
    ]);

    // Keep indicator locked frame-by-frame during hover-expand, drag resize, or viewport resize
    useEffect(() => {
      const region = navRegionRef.current;
      if (!region || typeof ResizeObserver === 'undefined') return;
      let rafId = 0;
      const observer = new ResizeObserver(() => {
        if (rafId) window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(() => {
          measureIndicator(true);
        });
      });
      observer.observe(region);
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        observer.disconnect();
      };
    }, [measureIndicator]);

    // Track scroll inside the categories list so active category border tracks seamlessly
    const handleCategoriesScroll = useCallback(() => {
      measureIndicator(true);
    }, [measureIndicator]);

    return (
      <div ref={navRegionRef} className="relative flex-1 min-h-0 flex flex-col">
        {/* Smoothly Sliding Active Tab Border & Tint */}
        <div
          aria-hidden="true"
          data-testid="sidebar-active-indicator"
          style={{
            transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
            width: `${indicator.width}px`,
            height: `${indicator.height}px`,
            opacity: indicator.visible ? 1 : 0,
            clipPath: indicator.clipPath,
            transition: indicator.instant
              ? 'none'
              : 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1), width 240ms cubic-bezier(0.22, 1, 0.36, 1), height 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease',
          }}
          className="pointer-events-none absolute top-0 left-0 z-0 will-change-transform rounded-lg bg-[#ff9000]/15 border border-[#ff9000]/45 shadow-[0_0_20px_rgba(255,144,0,0.08)] motion-reduce:!transition-none"
        />

          {/* Primary Navigation Links */}
          <div
            className={`${compact ? 'pt-3' : 'pt-4'} pb-3.5 space-y-1 shrink-0 ${
              compact ? 'px-2.5' : 'px-3'
            }`}
          >
            {[
              {
                id: 'dashboard' as SidebarNavSection,
                label: 'Dashboard',
                icon: DashboardHomeIcon,
                count: undefined as number | undefined,
                iconClass: 'text-zinc-500 dark:text-zinc-300',
              },
              {
                id: 'all' as SidebarNavSection,
                label: 'All Links',
                icon: SidebarAllLinksIcon,
                count: totalLinksCount,
                iconClass: 'text-zinc-500 dark:text-zinc-300',
              },
              {
                id: 'starred' as SidebarNavSection,
                label: 'Favorites',
                icon: SidebarFavoriteIcon,
                count: starredCount,
                iconClass: 'text-zinc-500 dark:text-zinc-300',
              },
              {
                id: 'recent' as SidebarNavSection,
                label: 'Recently Added',
                icon: SidebarRecentIcon,
                count: undefined as number | undefined,
                iconClass: 'text-zinc-500 dark:text-zinc-300',
              },
            ].map((item) => {
              const Icon = item.icon;
              const itemKey = `nav:${item.id}`;
              const isActive = activeTabKey === itemKey;
              return (
                <button
                  key={item.id}
                  ref={registerItemRef(itemKey)}
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onSelectNavSection(item.id);
                    if (isDrawer) onCloseMobile();
                  }}
                  title={
                    compact
                      ? item.count !== undefined
                        ? `${item.label} (${item.count})`
                        : item.label
                      : undefined
                  }
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center rounded-lg border border-transparent transition-colors duration-150 cursor-pointer relative z-10 ${
                    compact ? 'justify-center h-10 px-0' : 'justify-between px-3 py-2.5'
                  } ${
                    isActive
                      ? 'text-[#d97706] dark:text-[#ff9000] font-semibold'
                      : 'text-zinc-700 hover:bg-zinc-900/[0.05] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      size={compact ? 19 : 18}
                      active={isActive}
                      className={isActive ? 'text-[#d97706] dark:text-[#ff9000] shrink-0' : `${item.iconClass} shrink-0`}
                    />
                    {!compact && <span className="text-[13px] truncate">{item.label}</span>}
                  </span>

                  {!compact && item.count !== undefined && (
                    <span
                      className={`font-mono min-w-[22px] h-5 px-1.5 rounded-md text-[11px] font-medium leading-none inline-flex items-center justify-center shrink-0 transition-colors duration-150 ${
                        isActive ? 'bg-[#ff9000]/20 text-[#b45309] dark:text-[#ff9000]' : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Hairline Divider */}
          <div className="mx-3.5 border-t border-zinc-200 dark:border-white/[0.08] shrink-0 relative z-10" />

          {/* Clean Collapsible Categories Directory */}
          <div
            className={`flex-1 min-h-0 flex flex-col pt-3.5 pb-2 overflow-hidden relative z-10 ${
              compact ? 'px-2.5' : 'px-3'
            }`}
          >
            {!compact ? (
              <div className="flex items-center justify-between px-2 mb-2 shrink-0">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                  Categories
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onNewCategory();
                    if (isDrawer) onCloseMobile();
                  }}
                  aria-label="New Category"
                  title="Create new category"
                  className="w-6 h-6 rounded-md text-zinc-500 hover:text-[#d97706] hover:bg-zinc-900/[0.06] dark:text-zinc-400 dark:hover:text-[#ff9000] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <PiPlusBold size={12.5} />
                </button>
              </div>
            ) : (
              <div className="flex justify-center mb-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onNewCategory();
                  }}
                  aria-label="New Category"
                  title="Create new category"
                  className="w-10 h-9 rounded-lg bg-zinc-100 hover:bg-[#ff9000]/15 border border-dashed border-zinc-300 hover:border-[#ff9000]/55 text-zinc-500 hover:text-[#d97706] dark:bg-[#16161a] dark:hover:bg-[#ff9000]/15 dark:border-white/[0.12] dark:hover:border-[#ff9000]/45 dark:text-zinc-400 dark:hover:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <PiPlusBold size={14} />
                </button>
              </div>
            )}

            {/* Scrollable Category List */}
            <div
              ref={categoriesScrollRef}
              onScroll={handleCategoriesScroll}
              className="flex-1 overflow-y-auto no-scrollbar space-y-0.5 pr-0.5"
            >
              {categories.map((cat) => {
                const itemKey = `cat:${cat.slug}`;
                const isSelectedCat = activeTabKey === itemKey;
                const isPrivate = Boolean(cat.isPrivate);
                const isPrivateUnlocked = isPrivate && unlockedPrivateSlugs.has(cat.slug);
                const isExpanded =
                  expandedSlugs.has(cat.slug) && (!isPrivate || isPrivateUnlocked);
                const categoryLinks = linksByCategory[cat.slug] || [];
                const count = categoryCounts[cat.slug] || 0;
                const displayName = formatCategoryName(cat.name);

                if (compact) {
                  return (
                    <button
                      key={cat.id}
                      ref={registerItemRef(itemKey)}
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        onSelectCategory(cat.slug);
                      }}
                      title={`${displayName} (${count})`}
                      aria-label={displayName}
                      aria-current={isSelectedCat ? 'page' : undefined}
                      className={`w-full h-10 rounded-lg border border-transparent flex items-center justify-center transition-colors duration-150 cursor-pointer relative z-10 ${
                        isSelectedCat
                          ? 'text-[#d97706] dark:text-[#ff9000]'
                          : 'text-zinc-600 hover:bg-zinc-900/[0.05] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
                      }`}
                    >
                      <CategoryIcon
                        name={cat.icon || cat.slug}
                        size={20}
                        className="text-[#ff9000]"
                      />
                    </button>
                  );
                }

                return (
                  <div key={cat.id} className="flex flex-col">
                    {/* Category Parent Row — Clean Linear/VSCode Hierarchy */}
                    <div
                      ref={registerItemRef(itemKey)}
                      className={`group relative z-10 flex items-center justify-between gap-1 rounded-lg border border-transparent px-1.5 py-1.5 transition-colors duration-150 ${
                        isSelectedCat
                          ? 'text-[#d97706] dark:text-[#ff9000]'
                          : 'text-zinc-700 hover:bg-zinc-900/[0.045] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.045] dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-1 min-w-0 flex-1">
                        {/* Smooth Rotating Expand Chevron */}
                        <button
                          type="button"
                          onClick={(e) => onToggleExpand(cat, isPrivateUnlocked, e)}
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${displayName}`}
                          className="w-5 h-5 rounded-md text-zinc-400 hover:text-zinc-800 dark:text-zinc-500 dark:hover:text-zinc-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                        >
                          <PiCaretRightBold
                            size={10}
                            className={`transition-transform duration-150 ${
                              isExpanded ? 'rotate-90 text-zinc-700 dark:text-zinc-300' : ''
                            }`}
                          />
                        </button>

                        {/* Main Category Select Button — Identical Normal Icon for Public & Private */}
                        <button
                          type="button"
                          onClick={() => {
                            playRetroClick();
                            onSelectCategory(cat.slug);
                            if (isDrawer) onCloseMobile();
                          }}
                          aria-current={isSelectedCat ? 'page' : undefined}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer py-0.5"
                        >
                          <CategoryIcon
                            name={cat.icon || cat.slug}
                            size={18}
                            className={
                              isSelectedCat ? 'text-[#d97706] dark:text-[#ff9000] shrink-0' : 'text-[#ff9000]/90 shrink-0'
                            }
                          />
                          <span
                            className={`text-[13px] truncate leading-tight ${
                              isSelectedCat ? 'font-semibold text-[#d97706] dark:text-[#ff9000]' : 'font-medium'
                            }`}
                          >
                            {displayName}
                          </span>
                        </button>
                      </div>

                      {/* Right Side: Hover Actions Swap Cleanly Over Quiet Count */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <div className="hidden group-hover:flex items-center gap-0.5">
                          {(!isPrivate || isPrivateUnlocked) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                playRetroClick();
                                onShareCategoryQr(cat);
                                if (isDrawer) onCloseMobile();
                              }}
                              aria-label={`Share ${displayName} QR`}
                              title="Share via QR"
                              className="w-5 h-5 rounded-md text-zinc-500 hover:text-[#d97706] hover:bg-zinc-900/[0.06] dark:text-zinc-400 dark:hover:text-[#ff9000] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                            >
                              <HugeiconsIcon icon={QrCodeIcon} size={12.5} strokeWidth={1.85} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playRetroClick();
                              onEditCategory(cat);
                              if (isDrawer) onCloseMobile();
                            }}
                            aria-label={`Edit ${displayName}`}
                            title="Edit category"
                            className="w-5 h-5 rounded-md text-zinc-500 hover:text-zinc-950 hover:bg-zinc-900/[0.06] dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                          >
                            <PiPencilSimpleDuotone size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playRetroClick();
                              onDeleteCategory(cat);
                              if (isDrawer) onCloseMobile();
                            }}
                            aria-label={`Delete ${displayName}`}
                            title="Delete category"
                            className="w-5 h-5 rounded-md text-zinc-500 hover:text-red-600 hover:bg-red-500/10 dark:text-zinc-400 dark:hover:text-red-400 dark:hover:bg-red-500/15 flex items-center justify-center cursor-pointer"
                          >
                            <PiTrashDuotone size={12} />
                          </button>
                        </div>

                        <span
                          className={`group-hover:hidden font-mono min-w-[22px] h-5 px-1.5 mr-1 rounded-md text-[11px] font-medium leading-none inline-flex items-center justify-center transition-colors duration-150 ${
                            isSelectedCat ? 'bg-[#ff9000]/20 text-[#b45309] dark:text-[#ff9000]' : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {count}
                        </span>
                      </div>
                    </div>

                    {/* Expanded Category Bookmarks — Real Card Favicons Along Clean Hairline Guide */}
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-150 ease-out ${
                        isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="ml-[19px] pl-3 mt-0.5 mb-1.5 border-l border-zinc-200 dark:border-white/[0.09] space-y-0.5">
                          {categoryLinks.length > 0 ? (
                            categoryLinks.map((link) => {
                              const domain = extractDomain(link.url);
                              return (
                                <button
                                  key={link.id}
                                  type="button"
                                  tabIndex={isExpanded ? 0 : -1}
                                  onClick={() => {
                                    playRetroClick();
                                    onOpenLink(link);
                                    if (isDrawer) onCloseMobile();
                                  }}
                                  title={`${link.title || domain} — ${domain}`}
                                  className="group/link w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-md text-zinc-700 hover:bg-zinc-900/[0.05] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.05] dark:hover:text-white transition-colors cursor-pointer text-left"
                                >
                                  <span className="flex items-center gap-2.5 min-w-0">
                                    <SidebarLinkFavicon link={link} />
                                    <span className="font-mono text-[12px] font-medium text-zinc-700 group-hover/link:text-zinc-950 dark:text-zinc-200 dark:group-hover/link:text-white truncate leading-tight">
                                      {domain}
                                    </span>
                                  </span>
                                  <PiArrowUpRightBold
                                    size={11}
                                    className="text-zinc-400 group-hover/link:text-[#d97706] dark:text-zinc-500 dark:group-hover/link:text-[#ff9000] opacity-0 group-hover/link:opacity-100 transition-opacity shrink-0"
                                  />
                                </button>
                              );
                            })
                          ) : (
                            <button
                              type="button"
                              tabIndex={isExpanded ? 0 : -1}
                              onClick={() => {
                                playRetroClick();
                                onAddLinkInCategory(cat.slug);
                                if (isDrawer) onCloseMobile();
                              }}
                              className="w-full flex items-center gap-2 py-1.5 px-2 rounded-md text-[10.5px] text-zinc-500 hover:text-[#d97706] hover:bg-zinc-900/[0.04] dark:text-zinc-400 dark:hover:text-[#ff9000] dark:hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
                            >
                              <HugeiconsIcon
                                icon={AddCircleIcon}
                                size={14}
                                strokeWidth={1.9}
                                className="text-[#ff9000] shrink-0"
                              />
                              <span className="truncate leading-none">New Link</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
    );
  }
);

interface SidebarProps {
  categories: Category[];
  links: LinkItem[];
  subfoldersByCategory: Record<string, CategorySubfolder[]>;
  activeCategory: string;
  activeTag: string | null;
  activeNavSection: SidebarNavSection;
  isSettingsOpen: boolean;
  categoryCounts: Record<string, number>;
  totalLinksCount: number;
  starredCount: number;
  unlockedPrivateSlugs: Set<string>;
  hasPin: boolean;
  user: UserProfile;
  isCollapsed: boolean;
  sidebarWidth?: number;
  onSetCollapsed: (collapsed: boolean) => void;
  onResizeWidth: (width: number) => void;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectNavSection: (section: SidebarNavSection) => void;
  onSelectCategory: (slug: string) => void;
  onSelectSubfolder: (categorySlug: string, tag: string) => void;
  onOpenLink: (link: LinkItem) => void;
  onNewCategory: () => void;
  onEditCategory: (cat: Category) => void;
  onDeleteCategory: (cat: Category) => void;
  onShareCategoryQr: (cat: Category) => void;
  onAddLinkInCategory: (categorySlug: string) => void;
  onLockVault: () => void;
  onSetPin: () => void;
  onOpenSettings: () => void;
  onChangePhoto: (nextPhotoUrl: string) => Promise<void>;
  onSignOut: () => void;
  onShowToast?: (message: string, variant?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const Sidebar: React.FC<SidebarProps> = React.memo(
  ({
    categories,
    links,
    activeCategory,
    activeTag,
    activeNavSection,
    isSettingsOpen,
    categoryCounts,
    totalLinksCount,
    starredCount,
    unlockedPrivateSlugs,
    user,
    isCollapsed,
    sidebarWidth = SIDEBAR_DEFAULT_WIDTH,
    onSetCollapsed,
    onResizeWidth,
    onToggleCollapse,
    isMobileOpen,
    onCloseMobile,
    onSelectNavSection,
    onSelectCategory,
    onOpenLink,
    onNewCategory,
    onEditCategory,
    onDeleteCategory,
    onShareCategoryQr,
    onAddLinkInCategory,
    onOpenSettings,
    onChangePhoto,
    onSignOut,
    onShowToast,
  }) => {
    // Keep categories cleanly collapsed by default for a tidy executive tree; users expand on demand
    const [expandedSlugs, setExpandedSlugs] = useState<Set<string>>(() => new Set());
    const [isHoverExpanded, setIsHoverExpanded] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [dragPreviewWidth, setDragPreviewWidth] = useState<number | null>(null);
    const [dragPreviewShrunk, setDragPreviewShrunk] = useState<boolean | null>(null);

    const [profilePopoverOpen, setProfilePopoverOpen] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);

    const asideRef = useRef<HTMLElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);
    const avatarInputRef = useRef<HTMLInputElement>(null);
    const hoverTimerRef = useRef<number | null>(null);
    const suppressHoverUntilLeaveRef = useRef<boolean>(false);
    const resizeOriginLeftRef = useRef<number>(12);
    const resizeStartedShrunkRef = useRef<boolean>(false);

    const clearHoverTimer = () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
    };

    useEffect(() => {
      return () => clearHoverTimer();
    }, []);

    // Reset hover-expand whenever pinned expanded state changes
    useEffect(() => {
      if (!isCollapsed) {
        clearHoverTimer();
        suppressHoverUntilLeaveRef.current = false;
        setIsHoverExpanded(false);
      }
    }, [isCollapsed]);

    const handleSidebarMouseEnter = () => {
      if (!isCollapsed || isResizing || suppressHoverUntilLeaveRef.current) return;
      clearHoverTimer();
      hoverTimerRef.current = window.setTimeout(() => {
        setIsHoverExpanded(true);
      }, 95);
    };

    const handleSidebarMouseLeave = () => {
      clearHoverTimer();
      suppressHoverUntilLeaveRef.current = false;
      if (isResizing) return;
      if (isHoverExpanded) {
        hoverTimerRef.current = window.setTimeout(() => {
          setIsHoverExpanded(false);
        }, 120);
      }
    };

    const handleToggleCollapseButton = () => {
      playRetroClick();
      clearHoverTimer();
      if (isCollapsed) {
        suppressHoverUntilLeaveRef.current = false;
        setIsHoverExpanded(false);
        onSetCollapsed(false);
      } else {
        suppressHoverUntilLeaveRef.current = Boolean(asideRef.current?.matches(':hover'));
        setIsHoverExpanded(false);
        onSetCollapsed(true);
      }
    };

    const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      clearHoverTimer();
      const rect = asideRef.current?.getBoundingClientRect();
      resizeOriginLeftRef.current = rect ? rect.left : 12;
      resizeStartedShrunkRef.current = isCollapsed && !isHoverExpanded;
      setIsResizing(true);
      setDragPreviewWidth(
        isCollapsed && !isHoverExpanded ? SIDEBAR_COMPACT_WIDTH : sidebarWidth
      );
      setDragPreviewShrunk(isCollapsed && !isHoverExpanded);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isResizing) return;
      const next = computeSidebarDragState(
        e.clientX,
        resizeOriginLeftRef.current,
        resizeStartedShrunkRef.current
      );
      setDragPreviewWidth(next.width);
      setDragPreviewShrunk(next.isShrunk);
    };

    const finishResize = () => {
      if (!isResizing) return;
      const finalWidth = dragPreviewWidth;
      const finalShrunk = dragPreviewShrunk;

      setIsResizing(false);
      setDragPreviewWidth(null);
      setDragPreviewShrunk(null);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';

      if (finalShrunk !== null) {
        if (finalShrunk) {
          setIsHoverExpanded(false);
          onSetCollapsed(true);
        } else {
          setIsHoverExpanded(false);
          onSetCollapsed(false);
          if (finalWidth !== null) {
            onResizeWidth(finalWidth);
          }
        }
      }
    };

    const handleResizeDoubleClick = () => {
      playRetroClick();
      clearHoverTimer();
      setIsHoverExpanded(false);
      onToggleCollapse();
    };

    useEffect(() => {
      setAvatarFailed(false);
    }, [user.photoURL]);

    // Automatically collapse any private category tree when it becomes locked again
    useEffect(() => {
      setExpandedSlugs((prev) => {
        let changed = false;
        const next = new Set(prev);
        categories.forEach((c) => {
          if (c.isPrivate && !unlockedPrivateSlugs.has(c.slug) && next.has(c.slug)) {
            next.delete(c.slug);
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }, [categories, unlockedPrivateSlugs]);

    useEffect(() => {
      const handleClickOutside = (e: MouseEvent) => {
        if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
          setProfilePopoverOpen(false);
        }
      };
      if (profilePopoverOpen) {
        window.addEventListener('mousedown', handleClickOutside);
      }
      return () => window.removeEventListener('mousedown', handleClickOutside);
    }, [profilePopoverOpen]);

    const toggleExpand = (cat: Category, isPrivateUnlocked: boolean, e: React.MouseEvent) => {
      e.stopPropagation();
      playRetroClick();
      if (cat.isPrivate && !isPrivateUnlocked) {
        onSelectCategory(cat.slug);
        return;
      }
      setExpandedSlugs((prev) => {
        const next = new Set(prev);
        if (next.has(cat.slug)) {
          next.delete(cat.slug);
        } else {
          next.add(cat.slug);
        }
        return next;
      });
    };

    const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setUploadingPhoto(true);
      try {
        const compressedUrl = await compressAvatarFile(file, 128);
        await onChangePhoto(compressedUrl);
        setProfilePopoverOpen(false);
        onShowToast?.('Profile photo updated!', 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Photo upload failed!';
        onShowToast?.(msg.endsWith('!') ? msg : `${msg}!`, 'error');
      } finally {
        setUploadingPhoto(false);
      }
    };

    const resolvedName =
      `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.displayName || 'Vault Member';
    const initials = getUserInitials(resolvedName, user.email);

    // Group visible links per category slug so expanded folders display each link's real card favicon
    const linksByCategory = useMemo(() => {
      const map: Record<string, LinkItem[]> = {};
      for (const link of links) {
        const slug = (link.categorySlug || '').trim();
        if (!slug) continue;
        if (!map[slug]) {
          map[slug] = [];
        }
        map[slug].push(link);
      }
      return map;
    }, [links]);

    // Effective desktop sidebar state (supports continuous drag preview + hover-expand when shrunk)
    const effectiveCompact = isResizing
      ? Boolean(dragPreviewShrunk)
      : isCollapsed && !isHoverExpanded;
    const effectiveDesktopWidth = isResizing
      ? dragPreviewWidth ?? sidebarWidth
      : effectiveCompact
        ? SIDEBAR_COMPACT_WIDTH
        : sidebarWidth;

    const renderSidebarBody = (compact: boolean, isDrawer: boolean) => (
      <div className="flex flex-col h-full w-full select-none">
        {/* Shared Hidden Avatar Upload Input */}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarSelected}
          aria-label="Upload profile photo"
          className="hidden"
        />

        {/* Brand Header Row — Full Wordmark When Expanded, Uploaded Lh Mark When Shrunk */}
        {compact ? (
          <>
            <div className="flex items-center justify-center shrink-0 h-16 pt-1 px-2.5">
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onSelectNavSection('dashboard');
                  if (isDrawer) onCloseMobile();
                }}
                className="relative w-[42px] h-[42px] rounded-lg bg-[#141417] border border-zinc-300 dark:border-white/[0.12] hover:border-[#ff9000]/60 shadow-md dark:shadow-[0_6px_18px_rgba(0,0,0,0.48)] overflow-visible flex items-center justify-center transition-all duration-150 hover:scale-[1.03] active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9000]"
                aria-label="LinkHub Dashboard"
                title="LinkHub — Dashboard"
              >
                <LinkHubCompactLogo alt="LinkHub" className="rounded-[7px]" hatSize="md" />
              </button>
            </div>
            <div className="relative mx-2.5 border-t border-zinc-200 dark:border-white/[0.08] shrink-0">
              <NavbarFairyLights variant="sidebar-compact" />
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 shrink-0 h-[68px] pt-1.5 px-4 animate-in fade-in duration-200">
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onSelectNavSection('dashboard');
                  if (isDrawer) onCloseMobile();
                }}
                className="cursor-pointer focus:outline-none min-w-0 shrink-0"
                aria-label="LinkHub Dashboard"
              >
                <LinkHubLogo size="md" />
              </button>

              {isDrawer ? (
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onCloseMobile();
                  }}
                  aria-label="Close navigation drawer"
                  className="w-8 h-8 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-950 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] dark:text-zinc-400 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <PiXBold size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleToggleCollapseButton}
                  aria-label={isCollapsed ? 'Expand and pin sidebar' : 'Collapse sidebar'}
                  aria-expanded={!isCollapsed}
                  title={isCollapsed ? 'Keep sidebar open' : 'Collapse sidebar'}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9000] ${
                    isCollapsed
                      ? 'bg-[#ff9000]/14 text-[#ff9000] border border-[#ff9000]/30 hover:bg-[#ff9000]/22'
                      : 'text-zinc-400 hover:text-[#ff9000] hover:bg-white/[0.07] border border-transparent'
                  }`}
                >
                  <HugeiconsIcon
                    icon={PanelRightOpenIcon}
                    size={22}
                    strokeWidth={1.9}
                    className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isCollapsed ? 'rotate-180' : 'rotate-0'
                    }`}
                  />
                </button>
              )}
            </div>
            <div className="relative mx-3.5 border-t border-zinc-200 dark:border-white/[0.08] shrink-0">
              <NavbarFairyLights variant="sidebar" />
            </div>
          </>
        )}

        {/* Primary Navigation & Categories with Smooth Sliding Border Indicator */}
        <SidebarNavPanel
          compact={compact}
          isDrawer={isDrawer}
          isResizing={isResizing}
          sidebarWidth={effectiveDesktopWidth}
          categories={categories}
          linksByCategory={linksByCategory}
          activeCategory={activeCategory}
          activeNavSection={activeNavSection}
          isSettingsOpen={isSettingsOpen}
          categoryCounts={categoryCounts}
          totalLinksCount={totalLinksCount}
          starredCount={starredCount}
          unlockedPrivateSlugs={unlockedPrivateSlugs}
          expandedSlugs={expandedSlugs}
          onSelectNavSection={onSelectNavSection}
          onSelectCategory={onSelectCategory}
          onCloseMobile={onCloseMobile}
          onNewCategory={onNewCategory}
          onToggleExpand={toggleExpand}
          onShareCategoryQr={onShareCategoryQr}
          onEditCategory={onEditCategory}
          onDeleteCategory={onDeleteCategory}
          onOpenLink={onOpenLink}
          onAddLinkInCategory={onAddLinkInCategory}
        />

        {/* Bottom User Account Footer */}
        <div
          ref={profileRef}
          className={`relative border-t border-zinc-200 dark:border-white/[0.08] shrink-0 ${
            compact ? 'px-2.5 py-3 flex flex-col items-center gap-2.5' : 'px-3 py-3'
          }`}
        >
          {/* Floating Account Popover */}
          {profilePopoverOpen && (
            <div
              role="menu"
              aria-label="Account options"
              className={`absolute bottom-[calc(100%+8px)] min-w-[214px] rounded-lg bg-white border border-zinc-200 shadow-[0_18px_40px_rgba(15,23,42,0.16)] dark:bg-[#141418] dark:border-white/[0.12] dark:shadow-[0_18px_48px_rgba(0,0,0,0.88)] p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 ${
                compact ? 'left-2' : 'left-3 right-3'
              }`}
            >
              <button
                type="button"
                role="menuitem"
                disabled={uploadingPhoto}
                onClick={() => {
                  playRetroClick();
                  avatarInputRef.current?.click();
                }}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.08] dark:hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <PiCameraDuotone size={15} className="text-[#ff9000] shrink-0" />
                <span>{uploadingPhoto ? 'Uploading...' : 'Change profile photo'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  playRetroClick();
                  setProfilePopoverOpen(false);
                  onOpenSettings();
                  if (isDrawer) onCloseMobile();
                }}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.08] dark:hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <PiSlidersHorizontalDuotone size={15} className="text-zinc-500 dark:text-zinc-400 shrink-0" />
                <span>Profile &amp; Settings</span>
              </button>
              <div className="my-1 border-t border-zinc-200 dark:border-white/[0.08]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  playRetroClick();
                  setProfilePopoverOpen(false);
                  onSignOut();
                  if (isDrawer) onCloseMobile();
                }}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-500/10 dark:hover:text-red-300 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <PiSignOutDuotone size={15} className="shrink-0" />
                <span>Sign out</span>
              </button>
            </div>
          )}

          {compact && (
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onOpenSettings();
              }}
              aria-label="Open Settings"
              title="Profile & Settings"
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isSettingsOpen
                  ? 'bg-[#ff9000]/18 text-[#d97706] dark:text-[#ff9000]'
                  : 'text-zinc-500 hover:text-zinc-950 hover:bg-zinc-900/[0.06] dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.07]'
              }`}
            >
              <PiGearSixDuotone size={18} />
            </button>
          )}

          <div
            className={`flex items-center w-full ${
              compact ? 'justify-center' : 'justify-between gap-2'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setProfilePopoverOpen((prev) => !prev);
              }}
              aria-label="Account menu"
              aria-expanded={profilePopoverOpen}
              title={compact ? `${resolvedName} (${user.email || 'Cloud Vault'})` : undefined}
              className={`flex items-center gap-2.5 min-w-0 text-left rounded-lg p-1 -m-1 hover:bg-zinc-900/[0.05] dark:hover:bg-white/[0.05] transition-colors cursor-pointer ${
                compact ? 'justify-center' : 'flex-1'
              }`}
            >
              <span className="relative shrink-0">
                {user.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt={resolvedName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-9 h-9 rounded-lg object-cover border border-zinc-200 dark:border-white/15 shrink-0"
                  />
                ) : (
                  <span className="w-9 h-9 rounded-lg bg-[#ff9000] text-black text-xs font-extrabold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                )}
              </span>

              {!compact && (
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-semibold text-zinc-900 dark:text-white truncate leading-tight">
                    {resolvedName}
                  </div>
                  <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {user.email || 'Cloud Vault'}
                  </div>
                </div>
              )}
            </button>

            {!compact && (
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onOpenSettings();
                  if (isDrawer) onCloseMobile();
                }}
                aria-label="Open Settings"
                title="Profile & Settings"
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isSettingsOpen
                    ? 'bg-[#ff9000]/15 text-[#d97706] dark:text-[#ff9000]'
                    : 'text-zinc-500 hover:text-zinc-950 hover:bg-zinc-900/[0.06] dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.07]'
                }`}
              >
                <PiGearSixDuotone size={18} />
              </button>
            )}
          </div>
        </div>
      </div>
    );

    const layoutSlotWidth = isResizing
      ? dragPreviewWidth ?? sidebarWidth
      : isCollapsed
        ? SIDEBAR_COMPACT_WIDTH
        : sidebarWidth;
    const isHoverOverlay = isCollapsed && isHoverExpanded && !isResizing;

    return (
      <>
        {/* Desktop Interactive Sidebar: Steady Layout Slot + Overlay Hover-Expand (Navbar Never Shrinks) */}
        <div
          style={{ width: `${layoutSlotWidth}px` }}
          className={`hidden lg:block sticky top-3 my-3 ml-3 h-[calc(100dvh-1.5rem)] shrink-0 z-40 relative ${
            isResizing
              ? 'transition-none'
              : 'transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
        >
          <aside
            ref={asideRef}
            aria-label="Vault navigation"
            data-collapsed={effectiveCompact ? 'true' : 'false'}
            data-pinned-shrunk={isCollapsed ? 'true' : 'false'}
            onMouseEnter={handleSidebarMouseEnter}
            onMouseLeave={handleSidebarMouseLeave}
            style={{ width: `${effectiveDesktopWidth}px` }}
            className={`absolute inset-y-0 left-0 flex flex-col rounded-lg glass-sidebar overflow-visible ${
              isHoverOverlay
                ? 'shadow-[16px_0_40px_rgba(15,23,42,0.16)] dark:shadow-[16px_0_48px_rgba(0,0,0,0.88)] border-[#ff9000]/35 dark:border-[#ff9000]/25'
                : ''
            } ${
              isResizing
                ? 'transition-none'
                : 'transition-[width,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
            }`}
          >
            <div className="flex flex-col h-full w-full rounded-lg overflow-hidden">
              {renderSidebarBody(effectiveCompact, false)}
            </div>

            {/* Interactive Right-Edge Resize & Shrink Rail (Hover Highlight + Press-Drag + Double-Click) */}
            <div
              role="separator"
              tabIndex={0}
              aria-orientation="vertical"
              aria-label="Resize or shrink sidebar"
              aria-valuemin={SIDEBAR_COMPACT_WIDTH}
              aria-valuemax={SIDEBAR_MAX_WIDTH}
              aria-valuenow={effectiveDesktopWidth}
              title="Drag edge to resize or shrink · Double-click to toggle"
              onPointerDown={handleResizePointerDown}
              onPointerMove={handleResizePointerMove}
              onPointerUp={finishResize}
              onPointerCancel={finishResize}
              onDoubleClick={handleResizeDoubleClick}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  if (!isCollapsed && sidebarWidth <= SIDEBAR_MIN_EXPANDED_WIDTH) {
                    onSetCollapsed(true);
                  } else if (!isCollapsed) {
                    onResizeWidth(sidebarWidth - 16);
                  }
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  if (isCollapsed) {
                    onSetCollapsed(false);
                  } else {
                    onResizeWidth(sidebarWidth + 16);
                  }
                } else if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleResizeDoubleClick();
                }
              }}
              className="group/edge absolute -right-1.5 top-2 bottom-2 w-3 cursor-col-resize z-40 flex items-center justify-center focus:outline-none"
            >
              {/* Thin vertical rail line illuminated on edge hover or active drag */}
              <span
                aria-hidden="true"
                className={`w-[2px] h-full rounded-full transition-colors duration-150 ${
                  isResizing
                    ? 'bg-[#ff9000]'
                    : 'bg-transparent group-hover/edge:bg-[#ff9000]/70 group-focus-visible/edge:bg-[#ff9000]'
                }`}
              />
              {/* Minimal centered tactile grip line on edge hover/drag */}
              <span
                aria-hidden="true"
                className={`absolute w-[4px] h-9 rounded-full transition-opacity duration-150 ${
                  isResizing
                    ? 'opacity-100 bg-[#ff9000]'
                    : 'opacity-0 group-hover/edge:opacity-100 group-focus-visible/edge:opacity-100 bg-[#ff9000]'
                }`}
              />
            </div>
          </aside>
        </div>

        {/* Tablet Slide-Over Sidebar Drawer (md–lg) */}
        {isMobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              className="relative z-10 w-[272px] max-w-[84vw] h-[100dvh] glass-sidebar flex flex-col animate-in slide-in-from-left duration-200"
            >
              {renderSidebarBody(false, true)}
            </aside>
          </div>
        )}
      </>
    );
  }
);
