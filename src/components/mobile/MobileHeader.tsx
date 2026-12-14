import React, { useState, useRef, useEffect, useMemo } from 'react';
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
  Clock01Icon,
  LinkSquare01Icon,
  CheckmarkCircle02Icon,
} from '@hugeicons/core-free-icons';
import { LinkItem, UserProfile } from '../../types.ts';
import { getUserInitials, compressAvatarFile } from '../../utils/avatarUtils.ts';
import {
  filterLinksAddedWithinHours,
  formatMobileRecentTime,
} from '../../utils/mobileHelpers.ts';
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
    const [seenCount, setSeenCount] = useState<number>(0);
    const [nowMs, setNowMs] = useState<number>(() => Date.now());
    const [profileOpen, setProfileOpen] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);

    const bellRef = useRef<HTMLDivElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);
    const avatarInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      setAvatarFailed(false);
    }, [user.photoURL]);

    // Refresh timestamp every 60s and whenever notification panel opens so the 3-hour window stays exact
    useEffect(() => {
      setNowMs(Date.now());
      const id = window.setInterval(() => {
        setNowMs(Date.now());
      }, 60_000);
      return () => window.clearInterval(id);
    }, [notificationsOpen, allLinks.length]);

    const recent3hLinks = useMemo(
      () => filterLinksAddedWithinHours(allLinks, 3, nowMs),
      [allLinks, nowMs]
    );

    const hasUnread3h = recent3hLinks.length > 0 && recent3hLinks.length > seenCount;

    useEffect(() => {
      if (!notificationsOpen && !profileOpen) return;
      const handleOutside = (e: MouseEvent) => {
        if (
          notificationsOpen &&
          bellRef.current &&
          !bellRef.current.contains(e.target as Node)
        ) {
          setNotificationsOpen(false);
        }
        if (
          profileOpen &&
          profileRef.current &&
          !profileRef.current.contains(e.target as Node)
        ) {
          setProfileOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }, [notificationsOpen, profileOpen]);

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
              className="w-10 h-10 -ml-1.5 rounded-xl text-white hover:bg-white/[0.06] active:scale-90 flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0"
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

          {/* Right: Search Icon, 3-Hour Notification Bell, Circular Orange Profile Avatar */}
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
              className="w-10 h-10 rounded-full text-white/95 hover:text-[#FF9500] hover:bg-white/[0.06] active:scale-95 flex items-center justify-center transition-all cursor-pointer shrink-0"
            >
              <HugeiconsIcon icon={Search01Icon} size={21} strokeWidth={2} />
            </button>

            {/* Notification Bell: Strictly Shows Links Added in the Last 3 Hours */}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setProfileOpen(false);
                  setNowMs(Date.now());
                  setSeenCount(recent3hLinks.length);
                  setNotificationsOpen((prev) => !prev);
                }}
                aria-label="Recent notifications"
                aria-expanded={notificationsOpen}
                className={`relative w-10 h-10 rounded-full hover:bg-white/[0.06] active:scale-95 flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                  notificationsOpen ? 'text-[#FF9500] bg-white/[0.07]' : 'text-white/95'
                }`}
              >
                <HugeiconsIcon icon={Notification02Icon} size={21} strokeWidth={2} />
                {hasUnread3h && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF453A] ring-2 ring-[#08090D]"
                  />
                )}
              </button>

              {notificationsOpen && (
                <div
                  role="dialog"
                  aria-label="Recent notifications"
                  className="absolute right-0 top-[calc(100%+8px)] w-[300px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#17171D] border border-[#303039] shadow-[0_20px_50px_rgba(0,0,0,0.92)] overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between gap-2 bg-[#14141B]">
                    <div className="min-w-0">
                      <div className="font-title text-[13.5px] font-bold text-white leading-tight">
                        Recent Additions
                      </div>
                      <div className="flex items-center gap-1 text-[10.5px] text-[#A5A5B5] mt-0.5">
                        <HugeiconsIcon icon={Clock01Icon} size={11} className="text-[#FF9500]" />
                        <span>Last 3 hours only</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      aria-label="Close notifications"
                      className="w-7 h-7 rounded-lg text-[#A5A5B5] hover:text-white hover:bg-white/[0.06] flex items-center justify-center cursor-pointer"
                    >
                      <HugeiconsIcon icon={Cancel01Icon} size={15} />
                    </button>
                  </div>

                  <div className="max-h-[260px] overflow-y-auto divide-y divide-white/[0.06]">
                    {recent3hLinks.map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => {
                          playRetroClick();
                          setNotificationsOpen(false);
                          onOpenLink(link);
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-white/[0.05] transition-colors flex items-center justify-between gap-2.5 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white truncate">
                            {link.title}
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-[#A5A5B5] mt-0.5">
                            <HugeiconsIcon
                              icon={Clock01Icon}
                              size={11}
                              className="text-[#FF9500] shrink-0"
                            />
                            <span className="font-mono truncate">
                              Added {formatMobileRecentTime(link.createdAt, nowMs)}
                            </span>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF9500] shrink-0">
                          <span>Open</span>
                          <HugeiconsIcon icon={LinkSquare01Icon} size={11.5} strokeWidth={2.2} />
                        </span>
                      </button>
                    ))}
                    {recent3hLinks.length === 0 && (
                      <div className="px-4 py-6 flex flex-col items-center text-center gap-2">
                        <div className="w-9 h-9 rounded-xl bg-[#202029] border border-white/[0.08] text-[#FF9500] flex items-center justify-center">
                          <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} strokeWidth={1.9} />
                        </div>
                        <div className="text-xs font-semibold text-white">
                          No links added in the last 3 hours
                        </div>
                        <p className="text-[11px] text-[#9A9AAA] leading-relaxed max-w-[220px]">
                          Bookmarks you save within the past 3 hours appear right here.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Account Button (Matches Web Account Button with Category rounded-lg Corners) */}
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
                  className="absolute right-0 top-[calc(100%+8px)] w-60 rounded-2xl bg-[#17171D] border border-[#303039] shadow-[0_20px_50px_rgba(0,0,0,0.92)] overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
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
                      className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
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
                      className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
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
                      className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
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
                      className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-white hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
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
                      className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium text-red-400 hover:bg-red-500/10 flex items-center gap-2.5 cursor-pointer"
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
      </header>
    );
  }
);
