import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { PiUserDuotone } from 'react-icons/pi';
import {
  Search01Icon,
  Notification02Icon,
  Settings02Icon,
  LockSync01Icon,
  QrCodeScanIcon,
  Logout01Icon,
  Camera01Icon,
  Cancel01Icon,
} from '@hugeicons/core-free-icons';
import { LinkItem, UserProfile } from '../../types.ts';
import { compressAvatarFile } from '../../utils/avatarUtils.ts';
import { formatMobileRecentTime } from '../../utils/mobileHelpers.ts';
import { extractDomain } from '../../utils/vaultLogic.ts';
import { playRetroClick } from '../../utils/sound.ts';
import { LinkHubLogo } from '../LinkHubLogo.tsx';
import { ToastVariant } from '../ui/Toast.tsx';
import { NavbarFairyLights } from '../NavbarFairyLights.tsx';

interface MobileHeaderProps {
  user: UserProfile;
  allLinks?: LinkItem[];
  isMenuOpen: boolean;
  onToggleMenu: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onOpenScanQr: () => void;
  onLockVault: () => void;
  onChangePhoto: (nextPhotoUrl: string) => Promise<void>;
  onSignOut: () => void;
  onOpenLink: (link: LinkItem) => void;
  onShowToast?: (message: string, variant?: ToastVariant) => void;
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

export const MobileHeader: React.FC<MobileHeaderProps> = React.memo(
  ({
    user,
    isMenuOpen,
    onToggleMenu,
    onOpenSearch,
    onOpenSettings,
    onOpenScanQr,
    onLockVault,
    onChangePhoto,
    onSignOut,
    onOpenLink,
    onShowToast,
    notifications = [],
    unreadNotificationCount,
    readNotificationIds = EMPTY_READ_SET,
    notificationNowMs,
    onRefreshNotificationClock,
    onMarkNotificationRead,
    onMarkAllNotificationsRead,
    onDismissNotification,
    onClearAllNotifications,
  }) => {
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [selectedNotification, setSelectedNotification] = useState<LinkItem | null>(null);
    const [profileOpen, setProfileOpen] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);

    const profileRef = useRef<HTMLDivElement>(null);
    const avatarInputRef = useRef<HTMLInputElement>(null);

    const nowMs = notificationNowMs ?? Date.now();
    const activeNotifications = notifications;
    const unreadCount =
      typeof unreadNotificationCount === 'number'
        ? unreadNotificationCount
        : activeNotifications.filter((link) => !readNotificationIds.has(link.id)).length;

    useEffect(() => {
      setAvatarFailed(false);
    }, [user.photoURL]);

    // Refresh timestamp when mobile notification sheet opens so relative timestamps stay accurate
    useEffect(() => {
      if (notificationsOpen) {
        onRefreshNotificationClock?.();
      }
    }, [notificationsOpen, onRefreshNotificationClock]);

    // Lock background body scrolling while either mobile sheet is open
    useEffect(() => {
      if (!notificationsOpen && !selectedNotification) return;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }, [notificationsOpen, selectedNotification]);

    useEffect(() => {
      if (!notificationsOpen && !profileOpen && !selectedNotification) return;
      const handleOutside = (e: MouseEvent) => {
        const target = e.target as Node;
        if (
          profileOpen &&
          profileRef.current &&
          !profileRef.current.contains(target)
        ) {
          setProfileOpen(false);
        }
      };
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setNotificationsOpen(false);
          setProfileOpen(false);
          setSelectedNotification(null);
        }
      };
      document.addEventListener('mousedown', handleOutside);
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        window.removeEventListener('keydown', handleKeyDown);
      };
    }, [notificationsOpen, profileOpen, selectedNotification]);

    const resolvedName =
      `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.displayName;

    const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setUploadingPhoto(true);
      try {
        const compressed = await compressAvatarFile(file, 128);
        await onChangePhoto(compressed);
        setProfileOpen(false);
      } catch (err) {
        onShowToast?.(
          err instanceof Error ? err.message : 'Could not update profile photo.',
          'error'
        );
      } finally {
        setUploadingPhoto(false);
      }
    };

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

    return (
      <header className="sticky top-0 z-30 w-full bg-[#F4F4F6]/92 dark:bg-[#08090D]/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-white/[0.04] px-3.5 pt-[max(1rem,env(safe-area-inset-top))] pb-2.5 transition-colors">
        <NavbarFairyLights variant="mobile" />
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarSelected}
          aria-label="Upload profile photo"
          className="hidden"
        />

        <div className="flex items-center justify-between gap-2 min-h-[42px]">
          {/* Left: Modern Staggered Morphing Hamburger Button + Original LinkHub Logo */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setNotificationsOpen(false);
                setProfileOpen(false);
                onToggleMenu();
              }}
              aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMenuOpen}
              className="group relative w-10 h-10 -ml-1.5 rounded-lg hover:bg-zinc-900/[0.06] dark:hover:bg-white/[0.06] active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9000]"
            >
              <span aria-hidden="true" className="relative w-[20px] h-[14px] flex flex-col justify-between items-start">
                <span
                  className={`block h-[2px] rounded-full origin-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isMenuOpen
                      ? 'w-[20px] translate-y-[6px] rotate-45 bg-[#d97706] dark:bg-[#FF9500]'
                      : 'w-[20px] bg-zinc-800 dark:bg-white group-hover:bg-[#d97706] dark:group-hover:bg-[#FF9500]'
                  }`}
                />
                <span
                  className={`block h-[2px] rounded-full transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isMenuOpen
                      ? 'w-0 opacity-0 -translate-x-1 bg-[#d97706] dark:bg-[#FF9500]'
                      : 'w-[13px] opacity-100 bg-zinc-800 dark:bg-white/85 group-hover:w-[20px] group-hover:bg-[#d97706] dark:group-hover:bg-[#FF9500]'
                  }`}
                />
                <span
                  className={`block h-[2px] rounded-full origin-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isMenuOpen
                      ? 'w-[20px] -translate-y-[6px] -rotate-45 bg-[#d97706] dark:bg-[#FF9500]'
                      : 'w-[16px] bg-zinc-800 dark:bg-white group-hover:w-[20px] group-hover:bg-[#d97706] dark:group-hover:bg-[#FF9500]'
                  }`}
                />
              </span>
            </button>

            <div className="shrink-0 translate-y-[2px]">
              <LinkHubLogo size="md" />
            </div>
          </div>

          {/* Right: Square Search Icon, Square Notifications Bell, Rounded Account Avatar */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setNotificationsOpen(false);
                setProfileOpen(false);
                onOpenSearch();
              }}
              aria-label="Search bookmarks"
              className="w-9 h-9 rounded-lg border border-zinc-200/90 bg-white/80 hover:bg-zinc-100 hover:border-zinc-300 text-zinc-700 hover:text-[#d97706] dark:border-white/[0.15] dark:bg-white/[0.04] dark:hover:bg-white/[0.09] dark:hover:border-white/[0.26] dark:text-white/95 dark:hover:text-[#FF9500] active:scale-95 flex items-center justify-center transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9000]"
            >
              <HugeiconsIcon icon={Search01Icon} size={18} strokeWidth={2} />
            </button>

            {/* Notification Bell: Synchronized Recent Bookmarks Notification Center */}
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setProfileOpen(false);
                onRefreshNotificationClock?.();
                setNotificationsOpen((prev) => !prev);
              }}
              aria-label="Recent notifications"
              aria-expanded={notificationsOpen}
              className={`relative w-9 h-9 rounded-lg border active:scale-95 flex items-center justify-center transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9000] ${
                notificationsOpen
                  ? 'border-[#d97706]/50 bg-[#ff9000]/12 text-[#d97706] dark:border-[#FF9500]/55 dark:bg-[#FF9500]/12 dark:text-[#FF9500]'
                  : 'border-zinc-200/90 bg-white/80 hover:bg-zinc-100 hover:border-zinc-300 text-zinc-700 hover:text-[#d97706] dark:border-white/[0.15] dark:bg-white/[0.04] dark:hover:bg-white/[0.09] dark:hover:border-white/[0.26] dark:text-white/95 dark:hover:text-[#FF9500]'
              }`}
            >
              <HugeiconsIcon icon={Notification02Icon} size={18} strokeWidth={2} />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF453A] ring-2 ring-white dark:ring-[#12131A]"
                />
              )}
            </button>

            {/* Profile Account Button (Photo Only on Mobile) */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setNotificationsOpen(false);
                  setProfileOpen((prev) => !prev);
                }}
                aria-haspopup="menu"
                aria-label={`Account menu${resolvedName ? ` (${resolvedName})` : ''}`}
                aria-expanded={profileOpen}
                className={`relative w-9 h-9 rounded-full overflow-hidden flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9000] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F4F6] dark:focus-visible:ring-offset-[#08090D] ${
                  profileOpen
                    ? 'ring-2 ring-[#ff9000]'
                    : 'ring-1 ring-zinc-300 hover:ring-zinc-400 dark:ring-white/20 dark:hover:ring-white/40'
                }`}
              >
                {user.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt={resolvedName || 'Profile'}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="w-full h-full bg-[#ff9000] text-zinc-950 flex items-center justify-center">
                    <PiUserDuotone size={17} />
                  </span>
                )}
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  aria-label="Account actions"
                  className="absolute right-0 top-[calc(100%+8px)] w-64 rounded-lg bg-white border border-zinc-200 shadow-[0_20px_48px_rgba(15,23,42,0.16)] dark:bg-[#17171D] dark:border-[#303039] dark:shadow-[0_20px_50px_rgba(0,0,0,0.92)] overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-white/[0.07]">
                    <div className="font-title text-sm font-bold text-zinc-900 dark:text-white truncate">
                      {user.displayName || 'LinkHub User'}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-[#A5A5B5] truncate mt-0.5">
                      {user.email}
                    </div>
                  </div>

                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={uploadingPhoto}
                      onClick={() => {
                        playRetroClick();
                        avatarInputRef.current?.click();
                      }}
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:text-white dark:hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <HugeiconsIcon
                        icon={Camera01Icon}
                        size={16}
                        className="text-zinc-500 dark:text-[#A5A5B5] shrink-0"
                      />
                      <span>{uploadingPhoto ? 'Uploading...' : 'Change Profile Photo'}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playRetroClick();
                        setProfileOpen(false);
                        onOpenScanQr();
                      }}
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:text-white dark:hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <HugeiconsIcon
                        icon={QrCodeScanIcon}
                        size={16}
                        className="text-zinc-500 dark:text-[#A5A5B5] shrink-0"
                      />
                      <span>Scan QR / Share Code</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playRetroClick();
                        setProfileOpen(false);
                        onOpenSettings();
                      }}
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:text-white dark:hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <HugeiconsIcon
                        icon={Settings02Icon}
                        size={16}
                        className="text-zinc-500 dark:text-[#A5A5B5] shrink-0"
                      />
                      <span>Profile & Settings</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playRetroClick();
                        setProfileOpen(false);
                        onLockVault();
                      }}
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:text-white dark:hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <HugeiconsIcon
                        icon={LockSync01Icon}
                        size={16}
                        className="text-zinc-500 dark:text-[#A5A5B5] shrink-0"
                      />
                      <span>Lock Vault</span>
                    </button>

                    <div className="my-1 border-t border-zinc-200 dark:border-white/[0.07]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playRetroClick();
                        setProfileOpen(false);
                        onSignOut();
                      }}
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 flex items-center gap-2.5 cursor-pointer"
                    >
                      <HugeiconsIcon icon={Logout01Icon} size={16} className="shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Notifications Bottom Sheet (Portal with Backdrop Scrim) */}
        {notificationsOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Recent notifications"
              onClick={() => setNotificationsOpen(false)}
              className="fixed inset-0 z-[75] md:hidden bg-zinc-950/45 dark:bg-black/75 backdrop-blur-sm flex flex-col justify-end animate-in fade-in duration-150"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-h-[82dvh] bg-white border-t border-zinc-200 shadow-[0_-16px_44px_rgba(15,23,42,0.16)] dark:bg-[#12131A] dark:border-white/[0.12] dark:shadow-[0_-16px_50px_rgba(0,0,0,0.92)] rounded-t-2xl flex flex-col overflow-hidden pb-[max(1rem,env(safe-area-inset-bottom))] animate-in slide-in-from-bottom-6 duration-200"
              >
                {/* Sheet Drag Handle */}
                <div className="flex justify-center pt-2.5 pb-1 shrink-0">
                  <span aria-hidden="true" className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-white/[0.18]" />
                </div>

                {/* Clean Two-Row Header */}
                <div className="px-4 pt-2 pb-3 border-b border-zinc-200 bg-zinc-50 dark:border-white/[0.08] dark:bg-[#101117] shrink-0">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-title text-[16px] font-bold text-zinc-900 dark:text-white leading-tight whitespace-nowrap">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FF453A]/15 text-[#D92D20] border border-[#FF453A]/30 dark:bg-[#FF453A]/18 dark:text-[#FF5E54] whitespace-nowrap shrink-0 tabular-nums">
                          {unreadCount} new
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      aria-label="Close notifications"
                      className="w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-950 hover:bg-zinc-200/70 dark:text-[#A5A5B5] dark:hover:text-white dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <HugeiconsIcon icon={Cancel01Icon} size={18} />
                    </button>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 min-h-[36px]">
                    <span className="text-[12px] text-zinc-500 dark:text-[#9A9AAA] whitespace-nowrap tabular-nums">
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
                            className="min-h-[36px] px-3 rounded-lg text-[12px] font-semibold text-zinc-700 hover:text-zinc-950 bg-white hover:bg-zinc-100 border border-zinc-200 dark:text-zinc-200 dark:hover:text-white dark:bg-white/[0.05] dark:hover:bg-white/[0.09] dark:border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
                            title="Mark all notifications as read"
                          >
                            Mark read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleClearAllNotifications}
                          className="min-h-[36px] px-3 rounded-lg text-[12px] font-semibold text-zinc-700 hover:text-[#d97706] bg-white hover:bg-zinc-100 border border-zinc-200 dark:text-zinc-300 dark:hover:text-[#ff9000] dark:bg-white/[0.05] dark:hover:bg-white/[0.09] dark:border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
                          title="Clear all notifications"
                        >
                          Clear all
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Scrollable Feed / Empty State */}
                <div className="flex-1 min-h-0 max-h-[56dvh] overflow-y-auto overscroll-contain divide-y divide-zinc-200/80 dark:divide-white/[0.06]">
                  {activeNotifications.map((link) => {
                    const isUnread = !readNotificationIds.has(link.id);
                    const domain = extractDomain(link.url);
                    return (
                      <div
                        key={link.id}
                        className="group relative flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-zinc-50 active:bg-zinc-100 dark:hover:bg-white/[0.04] dark:active:bg-white/[0.08] transition-colors cursor-pointer"
                        onClick={() => handleSelectNotification(link)}
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <span
                            aria-hidden="true"
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                              isUnread ? 'bg-[#FF9500]' : 'bg-transparent'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-[13.5px] font-semibold leading-snug truncate ${
                                isUnread ? 'text-zinc-950 dark:text-white' : 'text-zinc-600 dark:text-zinc-300'
                              }`}
                            >
                              {link.title}
                            </div>
                            <div className="text-[12px] text-zinc-500 dark:text-[#A5A5B5] mt-0.5 truncate">
                              {domain} · Added {formatMobileRecentTime(link.createdAt, nowMs)}
                            </div>
                            {link.description ? (
                              <div className="text-[11.5px] text-zinc-500 mt-1 line-clamp-1">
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
                          className="w-10 h-10 -mr-1.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-200/70 dark:hover:text-zinc-100 dark:hover:bg-white/[0.08] rounded-lg flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                        >
                          <HugeiconsIcon icon={Cancel01Icon} size={15} />
                        </button>
                      </div>
                    );
                  })}

                  {activeNotifications.length === 0 && (
                    <div className="px-6 py-12 flex flex-col items-center justify-center text-center gap-3">
                      <div className="w-14 h-14 rounded-xl bg-[#ff9000]/10 border border-[#ff9000]/25 dark:bg-white/[0.04] dark:border-white/[0.09] flex items-center justify-center text-[#d97706] dark:text-[#FF9500]">
                        <HugeiconsIcon icon={Notification02Icon} size={26} strokeWidth={1.8} />
                      </div>
                      <div className="font-title text-[15px] font-bold text-zinc-900 dark:text-white">
                        No notifications
                      </div>
                      <p className="text-[12.5px] text-zinc-500 dark:text-[#9A9AAA] leading-relaxed max-w-[260px]">
                        You&apos;re all caught up! When new bookmarks are added or shared, they&apos;ll appear here.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Android Notification Detail Sheet when clicking a notification */}
        {selectedNotification &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Notification: ${selectedNotification.title}`}
              onClick={() => setSelectedNotification(null)}
              className="fixed inset-0 z-[80] bg-zinc-950/45 dark:bg-black/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in duration-150"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-white border-t sm:border border-zinc-200 shadow-[0_-12px_40px_rgba(15,23,42,0.16)] dark:bg-[#14151C] dark:border-white/[0.1] dark:shadow-[0_-12px_40px_rgba(0,0,0,0.88)] rounded-t-2xl sm:rounded-lg pb-[max(1.25rem,env(safe-area-inset-bottom))] animate-in slide-in-from-bottom-4 duration-200"
              >
                {/* Android Sheet Handle */}
                <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
                  <span aria-hidden="true" className="w-9 h-1 rounded-full bg-zinc-300 dark:bg-white/[0.18]" />
                </div>

                <div className="px-5 pt-3 pb-3.5 border-b border-zinc-200 dark:border-white/[0.07] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#d97706] dark:text-[#FF9500]">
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
                    className="w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={18} />
                  </button>
                </div>

                <div className="px-5 py-4 space-y-3.5">
                  <div>
                    <h3 className="font-title text-[16px] font-bold text-zinc-900 dark:text-white leading-snug">
                      {selectedNotification.title}
                    </h3>
                    <div className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-1">
                      {extractDomain(selectedNotification.url)}
                    </div>
                  </div>

                  <div className="px-3.5 py-2.5 rounded-lg bg-zinc-100 border border-zinc-200 dark:bg-[#0B0C10] dark:border-white/[0.08] font-mono text-[12px] text-[#b45309] dark:text-[#FF9500] break-all">
                    {selectedNotification.url}
                  </div>

                  {selectedNotification.description ? (
                    <p className="text-[13px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      {selectedNotification.description}
                    </p>
                  ) : null}

                  {selectedNotification.tags && selectedNotification.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNotification.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200 text-[11px] text-zinc-700 dark:bg-white/[0.05] dark:border-white/[0.08] dark:text-zinc-300"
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
                      onOpenLink(target);
                    }}
                    className="flex-1 h-11 rounded-lg bg-[#FF9500] hover:bg-[#ffa31a] active:bg-[#e58600] active:scale-[0.99] text-black font-semibold text-[13.5px] flex items-center justify-center transition-all cursor-pointer"
                  >
                    Open Link
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyNotificationUrl(selectedNotification.url)}
                    className="h-11 px-4 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-800 dark:bg-[#1B1C25] dark:hover:bg-[#222430] dark:border-white/[0.1] dark:text-zinc-100 font-medium text-[13.5px] flex items-center justify-center transition-colors cursor-pointer shrink-0"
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

