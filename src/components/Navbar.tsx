import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { BookmarkPlus } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  QrCodeIcon,
  PreferenceHorizontalIcon,
  Notification01Icon,
  Cancel01Icon,
} from '@hugeicons/core-free-icons';
import {
  PiMagnifyingGlassBold,
  PiFadersHorizontalDuotone,
  PiCaretDownBold,
  PiCommandBold,
  PiGlobeHemisphereWestDuotone,
  PiArrowUpRightBold,
  PiHashBold,
  PiXBold,
  PiCameraDuotone,
  PiGearSixDuotone,
  PiSignOutDuotone,
  PiUserDuotone,
  PiListBold,
  PiScanDuotone,
  PiLockKeyDuotone,
  PiKeyDuotone,
  PiUploadSimpleDuotone,
  PiDownloadSimpleDuotone,
} from 'react-icons/pi';
import { UserProfile, LinkItem, Category } from '../types.ts';
import { extractDomain } from '../utils/vaultLogic.ts';
import { formatMobileRecentTime } from '../utils/mobileHelpers.ts';
import {
  compressAvatarFile,
  getUserInitials,
} from '../utils/avatarUtils.ts';
import { playRetroClick } from '../utils/sound.ts';
import { LinkHubLogo } from './LinkHubLogo.tsx';
import { CategoryIcon } from './CategoryIcon.tsx';
import { NavbarFairyLights } from './NavbarFairyLights.tsx';

interface NavbarProps {
  onAddLink: () => void;
  onLockVault: () => void;
  onSetPin: () => void;
  onImport: () => void;
  onExport: () => void;
  onScanQr: () => void;
  onShareCategoryQr?: () => void;
  onOpenCommandSearch: () => void;
  onOpenMobileSidebar?: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  hasPin: boolean;
  user: UserProfile;
  onOpenSettings: () => void;
  onChangePhoto: (nextPhotoUrl: string) => Promise<void>;
  onSignOut: () => void;
  onShowToast?: (message: string, variant?: 'info' | 'success' | 'warning' | 'error') => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  links?: LinkItem[];
  categories?: Category[];
  onOpenLink?: (link: LinkItem) => void;
  onSelectCategory?: (slug: string) => void;
  onSelectTag?: (tag: string) => void;
  notifications?: LinkItem[];
  unreadNotificationCount?: number;
  readNotificationIds?: Set<string>;
  notificationNowMs?: number;
  onRefreshNotificationClock?: () => void;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onDismissNotification?: (id: string) => void;
  onClearAllNotifications?: () => void;
}

const EMPTY_READ_SET = new Set<string>();

export const Navbar: React.FC<NavbarProps> = React.memo(
  ({
    onAddLink,
    onLockVault,
    onSetPin,
    onImport,
    onExport,
    onScanQr,
    onShareCategoryQr,
    onOpenCommandSearch,
    onOpenMobileSidebar,
    searchQuery,
    onSearchChange,
    hasPin,
    user,
    onOpenSettings,
    onChangePhoto,
    onSignOut,
    onShowToast,
    searchInputRef,
    links = [],
    categories = [],
    onOpenLink,
    onSelectCategory,
    onSelectTag,
    notifications: activeNotifications = [],
    unreadNotificationCount: unreadCount = 0,
    readNotificationIds = EMPTY_READ_SET,
    notificationNowMs,
    onRefreshNotificationClock,
    onMarkNotificationRead,
    onMarkAllNotificationsRead,
    onDismissNotification,
    onClearAllNotifications,
  }) => {
    const [toolsOpen, setToolsOpen] = useState(false);
    const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [selectedNotification, setSelectedNotification] = useState<LinkItem | null>(null);
    const nowMs = notificationNowMs ?? Date.now();
    const [suggestionsOpen, setSuggestionsOpen] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [hasScrollMorphed, setHasScrollMorphed] = useState(false);

    const toolsMenuRef = useRef<HTMLDivElement>(null);
    const mobileToolsMenuRef = useRef<HTMLDivElement>(null);
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const bellRef = useRef<HTMLDivElement>(null);
    const mobileSearchWrapperRef = useRef<HTMLDivElement>(null);
    const desktopSearchWrapperRef = useRef<HTMLDivElement>(null);
    const avatarInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      setAvatarFailed(false);
    }, [user.photoURL]);

    useEffect(() => {
      const handleScroll = () => {
        const y = window.scrollY;
        setIsScrolled((prev) => {
          const next = prev ? y > 16 : y > 48;
          if (next !== prev) {
            setHasScrollMorphed(true);
          }
          return next;
        });
      };
      handleScroll();
      window.addEventListener('scroll', handleScroll, { passive: true });
      return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node;
        if (toolsMenuRef.current && !toolsMenuRef.current.contains(target)) {
          setToolsOpen(false);
        }
        if (mobileToolsMenuRef.current && !mobileToolsMenuRef.current.contains(target)) {
          setMobileToolsOpen(false);
        }
        if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
          setProfileMenuOpen(false);
        }
        if (bellRef.current && !bellRef.current.contains(target)) {
          setNotificationsOpen(false);
        }
        const inMobileSearch =
          mobileSearchWrapperRef.current && mobileSearchWrapperRef.current.contains(target);
        const inDesktopSearch =
          desktopSearchWrapperRef.current && desktopSearchWrapperRef.current.contains(target);
        if (!inMobileSearch && !inDesktopSearch) {
          setSuggestionsOpen(false);
        }
      };
      window.addEventListener('mousedown', handleClickOutside);
      return () => window.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setToolsOpen(false);
          setMobileToolsOpen(false);
          setProfileMenuOpen(false);
          setNotificationsOpen(false);
          setSelectedNotification(null);
        }
      };
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
    }, []);

    const handleMarkAllRead = () => {
      playRetroClick();
      onMarkAllNotificationsRead?.();
    };

    const handleClearAllNotifications = () => {
      playRetroClick();
      onClearAllNotifications?.();
      onShowToast?.('Notifications cleared.', 'info');
    };

    const handleDismissNotification = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      playRetroClick();
      onDismissNotification?.(id);
    };

    const handleSelectNotification = (link: LinkItem) => {
      playRetroClick();
      onMarkNotificationRead?.(link.id);
      setNotificationsOpen(false);
      setSelectedNotification(link);
    };

    const handleCopyNotificationUrl = async (url: string) => {
      playRetroClick();
      try {
        await navigator.clipboard.writeText(url);
        onShowToast?.('Link copied to clipboard.', 'success');
      } catch {
        onShowToast?.('Could not copy link.', 'error');
      }
    };

    const handleAvatarFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      setUploadingPhoto(true);
      try {
        const compressedUrl = await compressAvatarFile(file, 128);
        await onChangePhoto(compressedUrl);
        setProfileMenuOpen(false);
        onShowToast?.('Profile photo updated!', 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Photo upload failed!';
        onShowToast?.(msg.endsWith('!') ? msg : `${msg}!`, 'error');
      } finally {
        setUploadingPhoto(false);
      }
    };

    const resolvedName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.displayName;
    const initials = getUserInitials(resolvedName, user.email);
    const fullName = resolvedName || 'Account';

    const renderAvatar = (sizeClasses: string, textClasses: string) => {
      if (user.photoURL && !avatarFailed) {
        return (
          <img
            src={user.photoURL}
            alt={fullName}
            referrerPolicy="no-referrer"
            onError={() => setAvatarFailed(true)}
            className={`${sizeClasses} rounded-md object-cover border border-white/15 shrink-0`}
          />
        );
      }
      return (
        <span
          className={`${sizeClasses} rounded-md bg-[#ff9000] text-black flex items-center justify-center font-bold tracking-tight shrink-0 ${textClasses}`}
        >
          {initials}
        </span>
      );
    };

    const renderMobileProfileIcon = () => {
      if (user.photoURL && !avatarFailed) {
        return (
          <img
            src={user.photoURL}
            alt={fullName}
            referrerPolicy="no-referrer"
            onError={() => setAvatarFailed(true)}
            className="w-7 h-7 rounded-full object-cover border border-white/15 shrink-0"
          />
        );
      }
      return (
        <span className="w-7 h-7 rounded-full bg-[#ff9000] text-black flex items-center justify-center shrink-0">
          <PiUserDuotone size={15} />
        </span>
      );
    };

    const renderProfilePopover = (closeMenu: () => void) => (
      <div
        role="menu"
        aria-label="Account menu"
        className="absolute right-0 top-[calc(100%+8px)] w-72 max-w-[calc(100vw-1.5rem)] bg-[#141418] border border-white/[0.12] shadow-[0_20px_50px_rgba(0,0,0,0.9)] rounded-lg overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="p-4 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingPhoto}
              title="Change profile photo"
              aria-label="Change profile photo"
              className="relative group rounded-full shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9000]"
            >
              {renderAvatar('w-12 h-12', 'text-sm')}
              <span className="absolute inset-0 rounded-full bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <PiCameraDuotone size={16} className="text-white" />
              </span>
              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#1a1a22] border border-white/20 text-[#ff9000] flex items-center justify-center shadow">
                <PiCameraDuotone size={11} />
              </span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="font-title text-sm font-bold text-white truncate">
                {fullName}
              </div>
              <div className="text-xs text-zinc-400 truncate mt-0.5">{user.email}</div>
            </div>
          </div>
        </div>

        <div className="p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                playRetroClick();
                closeMenu();
                onOpenSettings();
              }}
              className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-zinc-200 hover:bg-white/[0.07] hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <PiGearSixDuotone size={15} className="text-zinc-400 shrink-0" />
              <span>Profile &amp; Settings</span>
            </button>

            <div className="my-1 border-t border-white/[0.07]" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                playRetroClick();
                closeMenu();
                onSignOut();
              }}
              className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <PiSignOutDuotone size={15} className="shrink-0" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      );

    const renderToolsDropdown = (closeMenu: () => void) => (
      <div
        role="menu"
        aria-label="Vault management tools"
        className="absolute right-0 top-[calc(100%+8px)] w-52 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-[#141418] border border-zinc-200 dark:border-white/[0.12] shadow-[0_18px_40px_rgba(15,23,42,0.14)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.9)] rounded-lg py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="px-3.5 py-2 text-[10px] uppercase font-semibold text-zinc-500 dark:text-zinc-400 tracking-[0.1em] border-b border-zinc-200/80 dark:border-white/[0.08] mb-1">
          Vault Management
        </div>

        <div className="px-1.5 space-y-0.5">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              playRetroClick();
              closeMenu();
              onAddLink();
            }}
            className="group w-full px-2.5 py-2 rounded-md text-left text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.07] dark:hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookmarkPlus size={15} strokeWidth={2} className="text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-white shrink-0 transition-colors" />
            <span>Add Bookmark</span>
          </button>

          {onShareCategoryQr && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                playRetroClick();
                closeMenu();
                onShareCategoryQr();
              }}
              className="group w-full px-2.5 py-2 rounded-md text-left text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.07] dark:hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <HugeiconsIcon
                icon={QrCodeIcon}
                size={16}
                strokeWidth={1.85}
                className="text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-white shrink-0 transition-colors"
              />
              <span>Share QR</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              playRetroClick();
              closeMenu();
              onScanQr();
            }}
            className="group w-full px-2.5 py-2 rounded-md text-left text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.07] dark:hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <PiScanDuotone
              size={16}
              className="text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-white shrink-0 transition-colors"
            />
            <span>Scan Code</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              playRetroClick();
              closeMenu();
              onSetPin();
            }}
            className="group w-full px-2.5 py-2 rounded-md text-left text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.07] dark:hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <PiKeyDuotone
              size={16}
              className="text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-white shrink-0 transition-colors"
            />
            <span>{hasPin ? 'Change PIN' : 'Set PIN'}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              playRetroClick();
              closeMenu();
              onImport();
            }}
            className="group w-full px-2.5 py-2 rounded-md text-left text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.07] dark:hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <PiUploadSimpleDuotone
              size={16}
              className="text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-white shrink-0 transition-colors"
            />
            <span>Import Links</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              playRetroClick();
              closeMenu();
              onExport();
            }}
            className="group w-full px-2.5 py-2 rounded-md text-left text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.07] dark:hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <PiDownloadSimpleDuotone
              size={16}
              className="text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-white shrink-0 transition-colors"
            />
            <span>Export Backup</span>
          </button>
        </div>

        <div className="my-1.5 border-t border-zinc-200/80 dark:border-white/[0.08]" />

        <div className="px-1.5">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              playRetroClick();
              closeMenu();
              onLockVault();
            }}
            className="group w-full px-2.5 py-2 rounded-md text-left text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/[0.07] dark:hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <PiLockKeyDuotone
              size={16}
              className="text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-white shrink-0 transition-colors"
            />
            <span>Lock Vault</span>
          </button>
        </div>
      </div>
    );

    const normalizedQuery = searchQuery.trim().toLowerCase();

    const matchedLinks = useMemo(() => {
      if (!normalizedQuery) return [];
      return links
        .filter(
          (l) =>
            l.title.toLowerCase().includes(normalizedQuery) ||
            l.url.toLowerCase().includes(normalizedQuery) ||
            (l.description || '').toLowerCase().includes(normalizedQuery) ||
            (l.tags || []).some((t) => t.toLowerCase().includes(normalizedQuery))
        )
        .slice(0, 5);
    }, [links, normalizedQuery]);

    const matchedCategories = useMemo(() => {
      if (!normalizedQuery) return [];
      return categories
        .filter((c) => c.name.toLowerCase().includes(normalizedQuery))
        .slice(0, 3);
    }, [categories, normalizedQuery]);

    const matchedTags = useMemo(() => {
      if (!normalizedQuery) return [];
      const tagSet = new Set<string>();
      const cleanTagQuery = normalizedQuery.replace(/^#/, '');
      if (!cleanTagQuery) return [];
      links.forEach((l) => {
        (l.tags || []).forEach((t) => {
          if (t.toLowerCase().includes(cleanTagQuery)) {
            tagSet.add(t);
          }
        });
      });
      return Array.from(tagSet).slice(0, 4);
    }, [links, normalizedQuery]);

    const hasSuggestions =
      matchedLinks.length > 0 || matchedCategories.length > 0 || matchedTags.length > 0;

    const renderSuggestionsDropdown = () => {
      if (!suggestionsOpen || !normalizedQuery) return null;

      return (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] bg-white dark:bg-[#141418] border border-zinc-200 dark:border-white/[0.12] rounded-lg shadow-[0_18px_40px_rgba(15,23,42,0.14)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.9)] py-2 z-50 max-h-[340px] overflow-y-auto overscroll-contain animate-in fade-in zoom-in-95 duration-150">
          {!hasSuggestions ? (
            <div className="px-4 py-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No matching links or categories for &ldquo;{searchQuery.trim()}&rdquo;
            </div>
          ) : (
            <div className="space-y-2">
              {matchedLinks.length > 0 && (
                <div>
                  <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Suggested Links
                  </div>
                  <div className="divide-y divide-zinc-200/70 dark:divide-white/[0.04]">
                    {matchedLinks.map((link) => {
                      const domain = extractDomain(link.url);
                      return (
                        <button
                          key={link.id}
                          type="button"
                          onClick={() => {
                            playRetroClick();
                            setSuggestionsOpen(false);
                            if (onOpenLink) {
                              onOpenLink(link);
                            }
                          }}
                          className="w-full px-3.5 py-2 text-left hover:bg-zinc-100 active:bg-zinc-200 dark:hover:bg-white/[0.07] dark:active:bg-white/[0.1] flex items-center justify-between gap-2.5 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-7 h-7 rounded-lg bg-zinc-100 border border-zinc-200 dark:bg-white/[0.05] dark:border-white/[0.08] flex items-center justify-center shrink-0">
                              {link.faviconUrl ? (
                                <img
                                  src={link.faviconUrl}
                                  alt=""
                                  className="w-4 h-4 object-contain rounded-[3px]"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <PiGlobeHemisphereWestDuotone size={15} className="text-[#ff9000]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                                {link.title}
                              </div>
                              <div className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                                {domain}
                              </div>
                            </div>
                          </div>
                          <PiArrowUpRightBold size={12} className="text-zinc-400 dark:text-zinc-500 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchedCategories.length > 0 && (
                <div>
                  <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Categories
                  </div>
                  <div>
                    {matchedCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          playRetroClick();
                          setSuggestionsOpen(false);
                          onSearchChange('');
                          if (onSelectCategory) {
                            onSelectCategory(cat.slug);
                          }
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-white/[0.07] active:bg-white/[0.1] flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <span className="w-6 h-6 rounded-md bg-[#ff9000]/15 text-[#ff9000] flex items-center justify-center shrink-0">
                          <CategoryIcon name={cat.icon || cat.slug} size={12} />
                        </span>
                        <span className="text-xs font-medium text-zinc-200 truncate">
                          {cat.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedTags.length > 0 && (
                <div className="px-3.5 pt-1 pb-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Tags
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {matchedTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          playRetroClick();
                          setSuggestionsOpen(false);
                          onSearchChange('');
                          if (onSelectTag) {
                            onSelectTag(tag);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-[#ff9000]/15 border border-white/[0.08] text-[11px] font-mono text-zinc-300 hover:text-[#ff9000] transition-colors cursor-pointer"
                      >
                        <PiHashBold size={11} className="text-[#ff9000]" />
                        <span>{tag}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      );
    };

    return (
      <header
        data-scrolled={isScrolled ? 'true' : 'false'}
        className={`sticky top-0 z-30 w-full md:px-7 lg:px-10 md:pt-5 md:pb-2 transition-colors duration-300 ${
          isScrolled
            ? 'bg-[#09090b]/84 backdrop-blur-xl md:bg-transparent md:backdrop-blur-none border-b border-white/[0.08] md:border-b-0'
            : 'bg-[#09090b]/80 backdrop-blur-md md:bg-transparent md:backdrop-blur-none border-b border-white/[0.08] md:border-b-0'
        }`}
      >
        {/* Shared Hidden Avatar File Input */}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarFileSelected}
          aria-label="Upload profile photo"
          className="hidden"
        />

        {/* ===================================================================
            CLASSIC SMALL-SCREEN HEADER (< md): Exact Previous Mobile Layout
           =================================================================== */}
        <div className="flex md:hidden flex-col gap-3 px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <LinkHubLogo size="sm" />

            <div className="flex items-center shrink-0">
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    setMobileToolsOpen(false);
                    setProfileMenuOpen((prev) => !prev);
                  }}
                  aria-haspopup="menu"
                  aria-expanded={profileMenuOpen}
                  aria-label={`Account menu (${initials})`}
                  className="h-9.5 pl-1.5 pr-3 rounded-full bg-[#141418] hover:bg-[#1c1c22] border border-white/[0.14] flex items-center gap-2 shrink-0 cursor-pointer transition-colors"
                >
                  {renderMobileProfileIcon()}
                  <span className="text-[12px] font-bold tracking-wider uppercase text-zinc-100">
                    {initials}
                  </span>
                  <PiCaretDownBold
                    size={11}
                    className={`text-zinc-400 transition-transform duration-200 ${
                      profileMenuOpen ? 'rotate-180 text-[#ff9000]' : ''
                    }`}
                  />
                </button>

                {profileMenuOpen && renderProfilePopover(() => setProfileMenuOpen(false))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full">
            <div ref={mobileSearchWrapperRef} className="relative flex-1 min-w-0">
              <div className="relative flex items-center gap-2.5 w-full bg-[#121216] border border-white/[0.12] focus-within:border-[#ff9000] transition-colors px-3.5 h-10.5 rounded-2xl">
                <PiMagnifyingGlassBold size={15} className="text-zinc-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSuggestionsOpen(true)}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setSuggestionsOpen(true);
                  }}
                  placeholder="Search links..."
                  className="w-full min-w-0 bg-transparent text-[13.5px] text-white font-title font-semibold tracking-[-0.01em] placeholder:font-title placeholder:font-semibold placeholder:tracking-[-0.01em] placeholder:text-zinc-400 outline-none caret-[#ff9000]"
                  aria-label="Search links"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      setSuggestionsOpen(false);
                    }}
                    className="text-zinc-400 hover:text-white p-1 rounded-md shrink-0 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <PiXBold size={12} />
                  </button>
                )}
              </div>

              {renderSuggestionsDropdown()}
            </div>

            <div className="relative shrink-0" ref={mobileToolsMenuRef}>
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setProfileMenuOpen(false);
                  setMobileToolsOpen((prev) => !prev);
                }}
                aria-label="Vault Tools"
                title="Vault Tools"
                className={`w-10.5 h-10.5 rounded-2xl border flex items-center justify-center transition-colors cursor-pointer ${
                  mobileToolsOpen
                    ? 'bg-[#1c1c22] text-[#ff9000] border-[#ff9000]/65'
                    : 'bg-[#141418] hover:bg-[#1c1c22] border-white/[0.12] text-[#ff9000]'
                }`}
              >
                <PiFadersHorizontalDuotone size={18} />
              </button>

              {mobileToolsOpen && renderToolsDropdown(() => setMobileToolsOpen(false))}
            </div>
          </div>

          <NavbarFairyLights variant="mobile" className="-bottom-[13px]" />
        </div>

        {/* ===================================================================
            TABLET & DESKTOP TOP BAR (md+): Crisp Square at Top -> Top-to-Bottom Animated Pill on Scroll
           =================================================================== */}
        <div
          className={`relative hidden md:flex items-center justify-between gap-4 mx-auto w-full transition-[max-width,border-radius,padding,background-color,border-color,box-shadow] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isScrolled
              ? 'navbar-morph-to-pill max-w-[940px] px-5 py-2.5 rounded-[32px] bg-white/90 dark:bg-[#121216]/88 backdrop-blur-lg border border-zinc-200 dark:border-white/[0.16] shadow-[0_12px_32px_rgba(15,23,42,0.12)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.1)]'
              : `${hasScrollMorphed ? 'navbar-morph-to-square ' : ''}max-w-[1380px] px-4 py-2.5 rounded-[8px] bg-white/90 dark:bg-[#101013]/88 backdrop-blur-sm border border-zinc-200/90 dark:border-white/[0.08] shadow-[0_4px_14px_rgba(15,23,42,0.04)] dark:shadow-none`
          }`}
        >
          <NavbarFairyLights variant="desktop" className={isScrolled ? 'px-7' : 'px-3'} />
          {/* Left: Tablet Menu Trigger + Morphing Search Input */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            {onOpenMobileSidebar && (
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onOpenMobileSidebar();
                }}
                aria-label="Open navigation menu"
                className={`lg:hidden w-9.5 h-9.5 text-zinc-700 hover:bg-black/[0.06] dark:text-zinc-200 hover:text-[#ff9000] dark:hover:bg-white/[0.07] flex items-center justify-center shrink-0 cursor-pointer transition-[border-radius,color,background-color] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isScrolled ? 'rounded-[19px]' : 'rounded-[8px]'
                }`}
              >
                <PiListBold size={19} />
              </button>
            )}

            <div className="lg:hidden shrink-0">
              <LinkHubLogo size="sm" />
            </div>

            <div
              ref={desktopSearchWrapperRef}
              className="relative flex-1 max-w-[540px] min-w-[200px]"
            >
              <div
                className={`relative flex items-center gap-2.5 w-full h-10 border border-zinc-200 dark:border-white/[0.09] focus-within:border-[#ff9000] transition-[border-radius,padding,background-color,border-color] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isScrolled
                    ? 'px-4 rounded-[20px] bg-zinc-100/90 hover:bg-zinc-200/70 focus-within:bg-white dark:bg-white/[0.05] dark:hover:bg-white/[0.075] dark:focus-within:bg-[#16161b]/90'
                    : 'px-3.5 rounded-[8px] bg-zinc-100/90 hover:bg-zinc-100 dark:bg-[#16161a] dark:hover:bg-[#1a1a1f]'
                }`}
              >
                <PiMagnifyingGlassBold size={15} className="text-zinc-500 dark:text-zinc-400 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSuggestionsOpen(true)}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setSuggestionsOpen(true);
                  }}
                  placeholder="Search links..."
                  className="w-full min-w-0 bg-transparent text-[13.5px] text-zinc-900 dark:text-white font-title font-semibold tracking-[-0.01em] placeholder:font-title placeholder:font-semibold placeholder:tracking-[-0.01em] placeholder:text-zinc-500 dark:placeholder:text-zinc-400 outline-none caret-[#ff9000] selection:bg-[#ff9000] selection:text-black"
                  aria-label="Search links"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      setSuggestionsOpen(false);
                    }}
                    className={`text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white p-1 shrink-0 cursor-pointer transition-[border-radius,color] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isScrolled ? 'rounded-[12px]' : 'rounded-[6px]'
                    }`}
                    aria-label="Clear search"
                  >
                    <PiXBold size={13} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      onOpenCommandSearch();
                    }}
                    title="Open Spotlight Search (⌘K)"
                    aria-label="Open Spotlight Search"
                    className={`font-mono shrink-0 h-6.5 inline-flex items-center gap-1 px-2 bg-zinc-200/75 hover:bg-zinc-200 border border-zinc-300/80 text-zinc-600 hover:text-zinc-950 dark:bg-white/[0.06] dark:hover:bg-white/[0.11] dark:border-white/[0.11] dark:hover:border-[#ff9000]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] text-[11px] font-semibold dark:text-zinc-300 dark:hover:text-[#ff9000] transition-[border-radius,color,background-color,border-color] duration-200 cursor-pointer ${
                      isScrolled ? 'rounded-full' : 'rounded-[6px]'
                    }`}
                  >
                    <PiCommandBold size={11.5} className="shrink-0 opacity-85" />
                    <span className="tracking-wide leading-none">K</span>
                  </button>
                )}
              </div>

              {renderSuggestionsDropdown()}
            </div>
          </div>

          {/* Right: QR Code, Vault Tools, Notifications Bell, Add Link CTA */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setNotificationsOpen(false);
                setToolsOpen(false);
                setSuggestionsOpen(false);
                if (onShareCategoryQr) {
                  onShareCategoryQr();
                } else {
                  onScanQr();
                }
              }}
              aria-label={onShareCategoryQr ? 'Share category QR code' : 'Scan QR code'}
              title={onShareCategoryQr ? 'Share QR code' : 'Scan QR code'}
              className={`w-9.5 h-9.5 flex items-center justify-center transition-[border-radius,color,background-color] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer shrink-0 text-zinc-600 hover:bg-black/[0.06] dark:text-zinc-300 hover:text-[#ff9000] dark:hover:bg-white/[0.07] ${
                isScrolled ? 'rounded-[19px]' : 'rounded-[8px]'
              }`}
            >
              <HugeiconsIcon icon={QrCodeIcon} size={19} strokeWidth={1.85} />
            </button>

            {/* Vault Tools (Import, Export, Share QR, PIN, Lock) */}
            <div className="relative" ref={toolsMenuRef}>
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setNotificationsOpen(false);
                  setToolsOpen((prev) => !prev);
                }}
                aria-label="Vault Tools"
                aria-expanded={toolsOpen}
                title="Vault Tools (Import, Export, Share QR, PIN)"
                className={`w-9.5 h-9.5 flex items-center justify-center transition-[border-radius,color,background-color] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer shrink-0 ${
                  isScrolled ? 'rounded-[19px]' : 'rounded-[8px]'
                } ${
                  toolsOpen
                    ? 'bg-[#ff9000]/16 text-[#ff9000]'
                    : 'text-zinc-600 hover:bg-black/[0.06] dark:text-zinc-300 hover:text-[#ff9000] dark:hover:bg-white/[0.07]'
                }`}
              >
                <HugeiconsIcon icon={PreferenceHorizontalIcon} size={19} strokeWidth={1.85} />
              </button>

              {toolsOpen && renderToolsDropdown(() => setToolsOpen(false))}
            </div>

            {/* Desktop Notification Bell: Top Right Utility with Real Web App Notifications */}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setToolsOpen(false);
                  setSuggestionsOpen(false);
                  onRefreshNotificationClock?.();
                  setNotificationsOpen((prev) => !prev);
                }}
                aria-label="Recent notifications"
                aria-expanded={notificationsOpen}
                title="Recent notifications"
                className={`relative w-9.5 h-9.5 flex items-center justify-center transition-[border-radius,color,background-color] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer shrink-0 ${
                  isScrolled ? 'rounded-[19px]' : 'rounded-[8px]'
                } ${
                  notificationsOpen
                    ? 'bg-[#ff9000]/16 text-[#ff9000]'
                    : 'text-zinc-600 hover:bg-black/[0.06] dark:text-zinc-300 hover:text-[#ff9000] dark:hover:bg-white/[0.07]'
                }`}
              >
                <HugeiconsIcon icon={Notification01Icon} size={19} strokeWidth={1.85} />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF453A] ring-2 ring-white dark:ring-[#101013]"
                  />
                )}
              </button>

              {notificationsOpen && (
                <div
                  role="dialog"
                  aria-label="Recent notifications"
                  className="absolute right-0 top-[calc(100%+8px)] w-[380px] max-w-[calc(100vw-2rem)] rounded-xl bg-white dark:bg-[#12131A] border border-zinc-200 dark:border-white/[0.12] shadow-[0_18px_40px_rgba(15,23,42,0.16)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.92)] overflow-hidden z-50 origin-top-right animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="px-4 pt-3.5 pb-3 border-b border-zinc-200/80 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#101117]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-title text-[14.5px] font-bold text-zinc-950 dark:text-white leading-tight whitespace-nowrap">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#FF453A]/12 text-[#D92D20] dark:bg-[#FF453A]/18 dark:text-[#FF5E54] border border-[#FF453A]/30 whitespace-nowrap shrink-0 tabular-nums">
                            {unreadCount} new
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setNotificationsOpen(false)}
                        aria-label="Close notifications"
                        className="w-7 h-7 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-[#A5A5B5] dark:hover:text-white dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <HugeiconsIcon icon={Cancel01Icon} size={15} />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11.5px] text-zinc-500 dark:text-[#9A9AAA] whitespace-nowrap tabular-nums">
                        {activeNotifications.length > 0
                          ? `Recent activity · ${activeNotifications.length} update${activeNotifications.length === 1 ? '' : 's'}`
                          : 'All caught up'}
                      </span>

                      {activeNotifications.length > 0 && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={handleMarkAllRead}
                              className="px-2 py-1 rounded-md text-[11px] font-semibold text-zinc-700 hover:text-zinc-950 hover:bg-zinc-200/70 dark:text-zinc-200 dark:hover:text-white dark:hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
                              title="Mark all notifications as read"
                            >
                              Mark read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleClearAllNotifications}
                            className="px-2 py-1 rounded-md text-[11px] font-semibold text-zinc-500 hover:text-[#c96e00] hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-[#ff9000] dark:hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
                            title="Clear all notifications"
                          >
                            Clear all
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="max-h-[340px] overflow-y-auto divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
                    {activeNotifications.map((link) => {
                      const isUnread = !readNotificationIds.has(link.id);
                      const domain = extractDomain(link.url);
                      return (
                        <div
                          key={link.id}
                          className="group relative flex items-start justify-between gap-2.5 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                          onClick={() => handleSelectNotification(link)}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span
                              aria-hidden="true"
                              className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                isUnread ? 'bg-[#ff9000]' : 'bg-transparent'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <div
                                className={`text-[13px] font-semibold leading-snug truncate ${
                                  isUnread ? 'text-zinc-950 dark:text-white' : 'text-zinc-600 dark:text-zinc-300'
                                }`}
                              >
                                {link.title}
                              </div>
                              <div className="text-[11.5px] text-zinc-500 dark:text-[#A5A5B5] mt-0.5 truncate">
                                {domain} · Added {formatMobileRecentTime(link.createdAt, nowMs)}
                              </div>
                              {link.description ? (
                                <div className="text-[11px] text-zinc-500 mt-1 line-clamp-1">
                                  {link.description}
                                </div>
                              ) : null}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDismissNotification(link.id, e)}
                            title="Dismiss notification"
                            aria-label="Dismiss notification"
                            className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-white/[0.08] rounded-md transition-all shrink-0 cursor-pointer"
                          >
                            <PiXBold size={12} />
                          </button>
                        </div>
                      );
                    })}

                    {activeNotifications.length === 0 && (
                      <div className="px-6 py-10 flex flex-col items-center text-center">
                        <div className="w-12 h-12 rounded-2xl bg-zinc-100 border border-zinc-200 dark:bg-white/[0.04] dark:border-white/[0.08] flex items-center justify-center text-[#c96e00] dark:text-[#ff9000]">
                          <HugeiconsIcon icon={Notification01Icon} size={22} strokeWidth={1.85} />
                        </div>
                        <div className="font-title text-[14px] font-bold text-zinc-950 dark:text-white mt-3.5">
                          No notifications
                        </div>
                        <p className="text-[12px] text-zinc-500 dark:text-[#9A9AAA] leading-relaxed max-w-[240px] mt-1">
                          You&apos;re all caught up! Newly added or shared bookmarks will appear here.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setNotificationsOpen(false);
                setToolsOpen(false);
                onAddLink();
              }}
              className={`font-title h-9.5 ml-1 bg-[#ff9000] hover:bg-[#ffa31a] active:scale-[0.98] text-black text-[13.5px] font-bold tracking-[-0.01em] inline-flex items-center gap-2 transition-[border-radius,padding,background-color,box-shadow,transform] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap shrink-0 ${
                isScrolled
                  ? 'px-5 rounded-[19px] shadow-[0_6px_18px_rgba(255,144,0,0.22)]'
                  : 'px-4 rounded-[8px] shadow-none'
              }`}
            >
              <BookmarkPlus size={17} strokeWidth={2.3} />
              <span>Add Link</span>
            </button>
          </div>
        </div>

        {/* Desktop Notification Detail Modal when clicking a notification */}
        {selectedNotification &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Notification: ${selectedNotification.title}`}
              onClick={() => setSelectedNotification(null)}
              className="fixed inset-0 z-[70] bg-black/50 dark:bg-black/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in duration-150"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-white dark:bg-[#14151C] border-t sm:border border-zinc-200 dark:border-white/[0.1] rounded-t-xl sm:rounded-lg shadow-[0_24px_60px_rgba(15,23,42,0.2)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.9)] pb-5 animate-in fade-in zoom-in-95 duration-150"
              >
                <div className="px-5 pt-4 pb-3.5 border-b border-zinc-200/80 dark:border-white/[0.07] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#c96e00] dark:text-[#ff9000]">
                      Bookmark Added
                    </div>
                    <div className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Added {formatMobileRecentTime(selectedNotification.createdAt, nowMs)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNotification(null)}
                    aria-label="Close notification details"
                    className="w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.06] dark:active:bg-white/[0.1] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={18} />
                  </button>
                </div>

                <div className="px-5 py-4 space-y-3.5">
                  <div>
                    <h3 className="font-title text-[16px] font-bold text-zinc-950 dark:text-white leading-snug">
                      {selectedNotification.title}
                    </h3>
                    <div className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-1">
                      {extractDomain(selectedNotification.url)}
                    </div>
                  </div>

                  <div className="px-3.5 py-2.5 rounded-lg bg-zinc-100 dark:bg-[#0B0C10] border border-zinc-200 dark:border-white/[0.08] font-mono text-[12px] text-[#c96e00] dark:text-[#ff9000] break-all">
                    {selectedNotification.url}
                  </div>

                  {selectedNotification.description ? (
                    <p className="text-[13px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {selectedNotification.description}
                    </p>
                  ) : null}

                  {selectedNotification.tags && selectedNotification.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNotification.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200 text-zinc-600 dark:bg-white/[0.05] dark:border-white/[0.08] text-[11px] dark:text-zinc-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="px-5 pt-1 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedNotification;
                      setSelectedNotification(null);
                      onOpenLink?.(target);
                    }}
                    className="flex-1 h-10 rounded-lg bg-[#ff9000] hover:bg-[#ffa31a] active:bg-[#e58600] active:scale-[0.99] text-black font-semibold text-[13.5px] flex items-center justify-center transition-all cursor-pointer"
                  >
                    Open Link
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyNotificationUrl(selectedNotification.url)}
                    className="h-10 px-4 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-800 dark:bg-[#1B1C25] dark:hover:bg-[#222430] dark:border-white/[0.1] dark:active:bg-white/[0.1] dark:text-zinc-100 font-medium text-[13.5px] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    Copy URL
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}
      </header>
    );
  }
);
