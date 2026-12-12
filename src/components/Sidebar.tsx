import React, { useState, useRef, useEffect, useMemo } from 'react';
import { FolderOpen } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { AddCircleIcon, QrCodeIcon } from '@hugeicons/core-free-icons';
import {
  PiHouseDuotone,
  PiStarFill,
  PiClockCounterClockwiseDuotone,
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
import {
  SIDEBAR_COMPACT_WIDTH,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_EXPANDED_WIDTH,
  computeSidebarDragState,
} from '../utils/sidebarResize.ts';
import { LinkHubLogo } from './LinkHubLogo.tsx';
import { CategoryIcon } from './CategoryIcon.tsx';

export type SidebarNavSection = 'dashboard' | 'all' | 'starred' | 'recent';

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
    <span className="w-[20px] h-[20px] rounded-[5px] bg-white border border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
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
        setIsHoverExpanded(false);
      }
    }, [isCollapsed]);

    const handleSidebarMouseEnter = () => {
      if (!isCollapsed || isResizing) return;
      clearHoverTimer();
      hoverTimerRef.current = window.setTimeout(() => {
        setIsHoverExpanded(true);
      }, 95);
    };

    const handleSidebarMouseLeave = () => {
      clearHoverTimer();
      if (isResizing) return;
      if (isHoverExpanded) {
        hoverTimerRef.current = window.setTimeout(() => {
          setIsHoverExpanded(false);
        }, 120);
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

        {/* Brand Header Row — Visible When Expanded, Hidden When Shrunk */}
        {!compact && (
          <>
            <div className="flex items-center justify-between shrink-0 h-16 px-4">
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onSelectNavSection('dashboard');
                  if (isDrawer) onCloseMobile();
                }}
                className="cursor-pointer focus:outline-none"
                aria-label="LinkHub Dashboard"
              >
                <LinkHubLogo size="md" />
              </button>

              {isDrawer && (
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onCloseMobile();
                  }}
                  aria-label="Close navigation drawer"
                  className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <PiXBold size={15} />
                </button>
              )}
            </div>
            <div className="mx-3.5 border-t border-white/[0.08] shrink-0" />
          </>
        )}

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
              icon: PiHouseDuotone,
              count: undefined as number | undefined,
              iconClass: 'text-[#ff9000]',
            },
            {
              id: 'all' as SidebarNavSection,
              label: 'All Links',
              icon: FolderOpen,
              count: totalLinksCount,
              iconClass: 'text-zinc-300',
            },
            {
              id: 'starred' as SidebarNavSection,
              label: 'Favorites',
              icon: PiStarFill,
              count: starredCount,
              iconClass: 'text-[#ff9000]',
            },
            {
              id: 'recent' as SidebarNavSection,
              label: 'Recently Added',
              icon: PiClockCounterClockwiseDuotone,
              count: undefined as number | undefined,
              iconClass: 'text-zinc-300',
            },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = !isSettingsOpen && activeNavSection === item.id;
            return (
              <button
                key={item.id}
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
                className={`w-full flex items-center rounded-lg transition-colors duration-150 cursor-pointer relative overflow-hidden ${
                  compact ? 'justify-center h-10 px-0' : 'justify-between px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#ff9000]/15 border border-[#ff9000]/45 text-[#ff9000] font-semibold'
                    : 'border border-transparent text-zinc-300 hover:bg-white/[0.06] hover:text-white font-medium'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    size={compact ? 19 : 18}
                    className={isActive ? 'text-[#ff9000] shrink-0' : `${item.iconClass} shrink-0`}
                  />
                  {!compact && <span className="text-[13px] truncate">{item.label}</span>}
                </span>

                {!compact && item.count !== undefined && (
                  <span
                    className={`font-mono min-w-[22px] h-5 px-1.5 rounded-md text-[11px] font-medium leading-none inline-flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-[#ff9000]/20 text-[#ff9000]'
                        : 'text-zinc-400'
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
        <div className="mx-3.5 border-t border-white/[0.08] shrink-0" />

        {/* Clean Collapsible Categories Directory */}
        <div
          className={`flex-1 min-h-0 flex flex-col pt-3.5 pb-2 overflow-hidden ${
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
                className="w-6 h-6 rounded-md text-zinc-400 hover:text-[#ff9000] hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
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
                className="w-10 h-9 rounded-lg bg-[#16161a] hover:bg-[#ff9000]/15 border border-dashed border-white/[0.12] hover:border-[#ff9000]/45 text-zinc-400 hover:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer"
              >
                <PiPlusBold size={14} />
              </button>
            </div>
          )}

          {/* Scrollable Category List */}
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-0.5 pr-0.5">
            {categories.map((cat) => {
              const isSelectedCat = !isSettingsOpen && activeCategory === cat.slug;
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
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      onSelectCategory(cat.slug);
                    }}
                    title={`${displayName} (${count})`}
                    aria-label={displayName}
                    className={`w-full h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer relative ${
                      isSelectedCat
                        ? 'bg-[#ff9000]/18 border border-[#ff9000]/45 text-[#ff9000]'
                        : 'border border-transparent text-zinc-300 hover:bg-white/[0.06] hover:text-white'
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
                    className={`group flex items-center justify-between gap-1 rounded-lg px-1.5 py-1.5 transition-colors ${
                      isSelectedCat && !activeTag
                        ? 'bg-white/[0.08] text-white'
                        : 'text-zinc-300 hover:bg-white/[0.045] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1 min-w-0 flex-1">
                      {/* Smooth Rotating Expand Chevron */}
                      <button
                        type="button"
                        onClick={(e) => toggleExpand(cat, isPrivateUnlocked, e)}
                        aria-expanded={isExpanded}
                        aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${displayName}`}
                        className="w-5 h-5 rounded-md text-zinc-500 hover:text-zinc-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <PiCaretRightBold
                          size={10}
                          className={`transition-transform duration-150 ${
                            isExpanded ? 'rotate-90 text-zinc-300' : ''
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
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer py-0.5"
                      >
                        <CategoryIcon
                          name={cat.icon || cat.slug}
                          size={18}
                          className={
                            isSelectedCat ? 'text-[#ff9000] shrink-0' : 'text-[#ff9000]/90 shrink-0'
                          }
                        />
                        <span className="text-[13px] font-medium truncate leading-tight">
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
                            className="w-5 h-5 rounded-md text-zinc-400 hover:text-[#ff9000] hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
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
                          className="w-5 h-5 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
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
                          className="w-5 h-5 rounded-md text-zinc-400 hover:text-red-400 hover:bg-red-500/15 flex items-center justify-center cursor-pointer"
                        >
                          <PiTrashDuotone size={12} />
                        </button>
                      </div>

                      <span className="group-hover:hidden font-mono min-w-[22px] h-5 px-1.5 mr-1 rounded-md text-[11px] font-medium leading-none inline-flex items-center justify-center text-zinc-400">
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
                      <div className="ml-[19px] pl-3 mt-0.5 mb-1.5 border-l border-white/[0.09] space-y-0.5">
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
                                className="group/link w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-md text-zinc-300 hover:bg-white/[0.05] hover:text-white transition-colors cursor-pointer text-left"
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <SidebarLinkFavicon link={link} />
                                  <span className="font-mono text-[12px] font-medium text-zinc-200 group-hover/link:text-white truncate leading-tight">
                                    {domain}
                                  </span>
                                </span>
                                <PiArrowUpRightBold
                                  size={11}
                                  className="text-zinc-500 group-hover/link:text-[#ff9000] opacity-0 group-hover/link:opacity-100 transition-opacity shrink-0"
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
                            className="w-full flex items-center gap-2 py-1.5 px-2 rounded-md text-[10.5px] text-zinc-400 hover:text-[#ff9000] hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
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

        {/* Bottom User Account Footer */}
        <div
          ref={profileRef}
          className={`relative border-t border-white/[0.08] shrink-0 ${
            compact ? 'px-2.5 py-3 flex flex-col items-center gap-2.5' : 'px-3 py-3'
          }`}
        >
          {/* Floating Account Popover */}
          {profilePopoverOpen && (
            <div
              role="menu"
              aria-label="Account options"
              className={`absolute bottom-[calc(100%+8px)] min-w-[214px] rounded-lg bg-[#141418] border border-white/[0.12] shadow-[0_18px_48px_rgba(0,0,0,0.88)] p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 ${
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
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-zinc-200 hover:bg-white/[0.08] hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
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
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-zinc-200 hover:bg-white/[0.08] hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <PiSlidersHorizontalDuotone size={15} className="text-zinc-400 shrink-0" />
                <span>Profile &amp; Settings</span>
              </button>
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  playRetroClick();
                  setProfilePopoverOpen(false);
                  onSignOut();
                  if (isDrawer) onCloseMobile();
                }}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 flex items-center gap-2.5 transition-colors cursor-pointer"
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
                  ? 'bg-[#ff9000]/18 text-[#ff9000]'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.07]'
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
              className={`flex items-center gap-2.5 min-w-0 text-left rounded-lg p-1 -m-1 hover:bg-white/[0.05] transition-colors cursor-pointer ${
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
                    className="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <span className="w-9 h-9 rounded-lg bg-[#ff9000] text-black text-xs font-extrabold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                )}
              </span>

              {!compact && (
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-semibold text-white truncate leading-tight">
                    {resolvedName}
                  </div>
                  <div className="text-[10.5px] text-zinc-400 truncate mt-0.5">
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
                    ? 'bg-[#ff9000]/15 text-[#ff9000]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.07]'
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
              : 'transition-[width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]'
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
                ? 'shadow-[16px_0_48px_rgba(0,0,0,0.88)] border-[#ff9000]/25'
                : ''
            } ${
              isResizing
                ? 'transition-none'
                : 'transition-[width,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]'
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
