import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { PiUserDuotone, PiCaretDownBold } from 'react-icons/pi';
import {
  RightToLeftListDashIcon,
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
import { getUserInitials, compressAvatarFile } from '../../utils/avatarUtils.ts';
import {
  filterLinksAddedWithinHours,
  formatMobileRecentTime,
} from '../../utils/mobileHelpers.ts';
import {
  loadNotificationState,
  saveNotificationState,
  computeNotificationFeed,
  markNotificationRead,
  markAllNotificationsRead,
  dismissNotification,
  clearAllNotifications,
  type NotificationFeedState,
} from '../../utils/notificationState.ts';
import { extractDomain } from '../../utils/vaultLogic.ts';
import { playRetroClick } from '../../utils/sound.ts';
import { LinkHubLogo } from '../LinkHubLogo.tsx';
import { ToastVariant } from '../ui/Toast.tsx';

interface MobileHeaderProps {
  user: UserProfile;
  allLinks: LinkItem[];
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
}

export const MobileHeader: React.FC<MobileHeaderProps> = React.memo(
  ({
    user,
    allLinks,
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
  }) => {
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [notificationFeedState, setNotificationFeedState] = useState<NotificationFeedState>(() =>
      loadNotificationState(user.uid)
    );
    const [selectedNotification, setSelectedNotification] = useState<LinkItem | null>(null);
    const [nowMs, setNowMs] = useState<number>(() => Date.now());
    const [profileOpen, setProfileOpen] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);

    const bellRef = useRef<HTMLDivElement>(null);
    const notificationsPanelRef = useRef<HTMLDivElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);
    const avatarInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      setNotificationFeedState(loadNotificationState(user.uid));
    }, [user.uid]);

    const updateNotificationState = (
      updater: (prev: NotificationFeedState) => NotificationFeedState
    ) => {
      setNotificationFeedState((prev) => {
        const next = updater(prev);
        saveNotificationState(user.uid, next);
        return next;
      });
    };

    useEffect(() => {
      setAvatarFailed(false);
    }, [user.photoURL]);

    // Refresh timestamp every 60s and whenever notification panel opens so time labels stay exact
    useEffect(() => {
      setNowMs(Date.now());
      const id = window.setInterval(() => {
        setNowMs(Date.now());
      }, 60_000);
      return () => window.clearInterval(id);
    }, [notificationsOpen, allLinks.length]);

    const {
      items: activeNotifications,
      unreadCount,
      readSet: readNotificationIds,
    } = useMemo(
      () => computeNotificationFeed(allLinks, notificationFeedState, nowMs, 48),
      [allLinks, notificationFeedState, nowMs]
    );

    useEffect(() => {
      if (!notificationsOpen && !profileOpen && !selectedNotification) return;
      const handleOutside = (e: MouseEvent) => {
        const target = e.target as Node;
        if (
          notificationsOpen &&
          bellRef.current &&
          !bellRef.current.contains(target) &&
          (!notificationsPanelRef.current || !notificationsPanelRef.current.contains(target))
        ) {
          setNotificationsOpen(false);
        }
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
    const initials = getUserInitials(resolvedName, user.email);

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
      const visibleIds = activeNotifications.map((link) => link.id);
      updateNotificationState((prev) => markAllNotificationsRead(prev, visibleIds));
    };

    const handleClearAllNotifications = () => {
      playRetroClick();
      const visibleIds = activeNotifications.map((link) => link.id);
      updateNotificationState((prev) => clearAllNotifications(prev, visibleIds));
      onShowToast?.('Notifications cleared.', 'info');
    };

    const handleDismissNotification = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      playRetroClick();
      updateNotificationState((prev) => dismissNotification(prev, id));
    };

    const handleSelectNotification = (link: LinkItem) => {
      playRetroClick();
      updateNotificationState((prev) => markNotificationRead(prev, link.id));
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
      <header className="sticky top-0 z-30 w-full bg-[#08090D]/95 backdrop-blur-md border-b border-white/[0.04] px-3.5 pt-[max(0.65rem,env(safe-area-inset-top))] pb-2.5">
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarSelected}
          aria-label="Upload profile photo"
          className="hidden"
        />

        <div className="flex items-center justify-between gap-2 min-h-[42px]">
          {/* Left: Animated Hamburger <-> Cross Hugeicon + Original LinkHub Logo */}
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
              className="w-10 h-10 -ml-1.5 rounded-lg text-white hover:bg-white/[0.06] active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0"
            >
              <span className="relative w-6 h-6 flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isMenuOpen
                      ? 'rotate-90 scale-50 opacity-0'
                      : 'rotate-0 scale-100 opacity-100'
                  }`}
                >
                  <HugeiconsIcon icon={RightToLeftListDashIcon} size={22} strokeWidth={2.5} />
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 flex items-center justify-center text-[#FF9500] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isMenuOpen
                      ? 'rotate-0 scale-100 opacity-100'
                      : '-rotate-90 scale-50 opacity-0'
                  }`}
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={22} strokeWidth={2.2} />
                </span>
              </span>
            </button>

            <div className="shrink-0">
              <LinkHubLogo size="md" />
            </div>
          </div>

          {/* Right: Search Icon, 3-Hour Notification Bell, Account Menu */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setNotificationsOpen(false);
                setProfileOpen(false);
                onOpenSearch();
              }}
              aria-label="Search bookmarks"
              className="w-10 h-10 rounded-lg text-white/95 hover:text-[#FF9500] hover:bg-white/[0.06] active:bg-white/[0.08] active:scale-95 flex items-center justify-center transition-all cursor-pointer shrink-0"
            >
              <HugeiconsIcon icon={Search01Icon} size={21} strokeWidth={2} />
            </button>

            {/* Notification Bell: Shows Bookmarks Added in the Last 3 Hours */}
            <div ref={bellRef}>
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setProfileOpen(false);
                  setNowMs(Date.now());
                  setNotificationsOpen((prev) => !prev);
                }}
                aria-label="Recent notifications"
                aria-expanded={notificationsOpen}
                className={`relative w-10 h-10 rounded-lg hover:bg-white/[0.06] active:bg-white/[0.08] active:scale-95 flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                  notificationsOpen ? 'text-[#FF9500] bg-white/[0.07]' : 'text-white/95 hover:text-[#FF9500]'
                }`}
              >
                <HugeiconsIcon icon={Notification02Icon} size={21} strokeWidth={2} />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF453A] ring-2 ring-[#08090D]"
                  />
                )}
              </button>
            </div>

            {/* Profile Account Button */}
            <div className="relative pl-0.5" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setNotificationsOpen(false);
                  setProfileOpen((prev) => !prev);
                }}
                aria-label={`Account menu (${initials})`}
                aria-expanded={profileOpen}
                className="h-9.5 pl-1.5 pr-2.5 rounded-lg bg-[#141418] hover:bg-[#1c1c22] border border-white/[0.14] flex items-center gap-2 shrink-0 active:scale-95 transition-all cursor-pointer"
              >
                {user.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt={resolvedName || 'Profile'}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-7 h-7 rounded-md object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-md bg-[#ff9000] text-black flex items-center justify-center shrink-0">
                    <PiUserDuotone size={15} />
                  </span>
                )}
                <span className="text-[12px] font-bold tracking-wider uppercase text-zinc-100">
                  {initials}
                </span>
                <PiCaretDownBold
                  size={11}
                  className={`text-zinc-400 transition-transform duration-200 ${
                    profileOpen ? 'rotate-180 text-[#ff9000]' : ''
                  }`}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  aria-label="Account actions"
                  className="absolute right-0 top-[calc(100%+8px)] w-60 rounded-lg bg-[#17171D] border border-[#303039] shadow-[0_20px_50px_rgba(0,0,0,0.92)] overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="px-4 py-3.5 border-b border-white/[0.07]">
                    <div className="font-title text-sm font-bold text-white truncate">
                      {user.displayName || 'LinkHub User'}
                    </div>
                    <div className="text-xs text-[#A5A5B5] truncate mt-0.5">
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
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <HugeiconsIcon
                        icon={Camera01Icon}
                        size={16}
                        className="text-[#A5A5B5] shrink-0"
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
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <HugeiconsIcon
                        icon={QrCodeScanIcon}
                        size={16}
                        className="text-[#A5A5B5] shrink-0"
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
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <HugeiconsIcon
                        icon={Settings02Icon}
                        size={16}
                        className="text-[#A5A5B5] shrink-0"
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
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <HugeiconsIcon
                        icon={LockSync01Icon}
                        size={16}
                        className="text-[#A5A5B5] shrink-0"
                      />
                      <span>Lock Vault</span>
                    </button>

                    <div className="my-1 border-t border-white/[0.07]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playRetroClick();
                        setProfileOpen(false);
                        onSignOut();
                      }}
                      className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-red-400 hover:bg-red-500/10 flex items-center gap-2.5 cursor-pointer"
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

        {/* Notifications Popover: Anchored cleanly in the Top-Right Corner */}
        {notificationsOpen && (
          <div
            ref={notificationsPanelRef}
            role="dialog"
            aria-label="Recent notifications"
            className="absolute right-3.5 top-[calc(100%+6px)] w-[320px] max-w-[calc(100vw-28px)] rounded-lg bg-[#14151C] border border-white/[0.1] shadow-[0_20px_50px_rgba(0,0,0,0.92)] overflow-hidden z-50 origin-top-right animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between gap-2 bg-[#111218]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-title text-[14px] font-bold text-white leading-tight">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF453A]/20 text-[#FF453A] border border-[#FF453A]/30">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#A5A5B5] mt-0.5">
                  {activeNotifications.length > 0
                    ? `Recent activity · ${activeNotifications.length} update${activeNotifications.length === 1 ? '' : 's'}`
                    : 'All caught up'}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="px-2 py-1 rounded-lg text-[11px] font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] active:bg-white/[0.08] transition-colors cursor-pointer"
                    title="Mark all as read"
                  >
                    Mark read
                  </button>
                )}
                {activeNotifications.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllNotifications}
                    className="px-2 py-1 rounded-lg text-[11px] font-medium text-zinc-400 hover:text-[#ff9000] hover:bg-white/[0.06] active:bg-white/[0.08] transition-colors cursor-pointer"
                    title="Clear all notifications"
                  >
                    Clear all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  aria-label="Close notifications"
                  className="w-8 h-8 rounded-lg text-[#A5A5B5] hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={16} />
                </button>
              </div>
            </div>

            <div className="max-h-[300px] overflow-y-auto divide-y divide-white/[0.06]">
              {activeNotifications.map((link) => {
                const isUnread = !readNotificationIds.has(link.id);
                const domain = extractDomain(link.url);
                return (
                  <div
                    key={link.id}
                    className="group relative flex items-start justify-between gap-2.5 px-4 py-3 hover:bg-white/[0.04] active:bg-white/[0.08] transition-colors cursor-pointer"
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
                          className={`text-[13px] font-semibold leading-snug truncate ${
                            isUnread ? 'text-white' : 'text-zinc-300'
                          }`}
                        >
                          {link.title}
                        </div>
                        <div className="text-[11.5px] text-[#A5A5B5] mt-0.5 truncate">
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
                      className="p-1 text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.08] rounded transition-all shrink-0"
                    >
                      <HugeiconsIcon icon={Cancel01Icon} size={13} />
                    </button>
                  </div>
                );
              })}

              {activeNotifications.length === 0 && (
                <div className="px-4 py-8 flex flex-col items-center text-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-400">
                    <HugeiconsIcon icon={Notification02Icon} size={18} strokeWidth={1.8} />
                  </div>
                  <div className="text-[13px] font-semibold text-white">
                    No notifications
                  </div>
                  <p className="text-[11.5px] text-[#9A9AAA] leading-relaxed max-w-[240px]">
                    You're all caught up! When new bookmarks are added or shared, they'll appear here.
                  </p>
                </div>
              )}
            </div>
          </div>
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
              className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in duration-150"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-[#14151C] border-t sm:border border-white/[0.1] rounded-t-xl sm:rounded-lg shadow-[0_-12px_40px_rgba(0,0,0,0.88)] pb-[max(1.25rem,env(safe-area-inset-bottom))] animate-in slide-in-from-bottom-4 duration-200"
              >
                {/* Android Sheet Handle */}
                <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
                  <span aria-hidden="true" className="w-9 h-1 rounded-full bg-white/[0.18]" />
                </div>

                <div className="px-5 pt-3 pb-3.5 border-b border-white/[0.07] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#FF9500]">
                      Bookmark Added
                    </div>
                    <div className="text-[12px] text-zinc-400 mt-0.5">
                      Added {formatMobileRecentTime(selectedNotification.createdAt, nowMs)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNotification(null)}
                    aria-label="Close notification details"
                    className="w-9 h-9 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] active:bg-white/[0.1] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={18} />
                  </button>
                </div>

                <div className="px-5 py-4 space-y-3.5">
                  <div>
                    <h3 className="font-title text-[16px] font-bold text-white leading-snug">
                      {selectedNotification.title}
                    </h3>
                    <div className="text-[12px] text-zinc-400 mt-1">
                      {extractDomain(selectedNotification.url)}
                    </div>
                  </div>

                  <div className="px-3.5 py-2.5 rounded-lg bg-[#0B0C10] border border-white/[0.08] font-mono text-[12px] text-[#FF9500] break-all">
                    {selectedNotification.url}
                  </div>

                  {selectedNotification.description ? (
                    <p className="text-[13px] text-zinc-300 leading-relaxed">
                      {selectedNotification.description}
                    </p>
                  ) : null}

                  {selectedNotification.tags && selectedNotification.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNotification.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-[11px] text-zinc-300"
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
                    className="h-11 px-4 rounded-lg bg-[#1B1C25] hover:bg-[#222430] border border-white/[0.1] active:bg-white/[0.1] text-zinc-100 font-medium text-[13.5px] flex items-center justify-center transition-colors cursor-pointer shrink-0"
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

