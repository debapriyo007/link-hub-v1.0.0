import React, { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Cancel01Icon,
  Home08Icon,
  FolderOpenIcon,
  FavouriteIcon,
  FileAddIcon,
  GithubIcon,
  NewTwitterIcon,
  InstagramIcon,
} from '@hugeicons/core-free-icons';
import { Category, UserProfile } from '../../types.ts';
import { formatCategoryName } from '../../utils/vaultLogic.ts';
import { playRetroClick } from '../../utils/sound.ts';
import { LinkHubLogo } from '../LinkHubLogo.tsx';
import { CategoryIcon } from '../CategoryIcon.tsx';
import { NavbarFairyLights } from '../NavbarFairyLights.tsx';

export const LINKHUB_APP_VERSION = '2.0.0';

interface MobileDrawerProps {
  isOpen: boolean;
  user: UserProfile;
  categories: Category[];
  activeCategory: string;
  starredOnly: boolean;
  categoryCounts: Record<string, number>;
  totalLinksCount: number;
  starredCount: number;
  vaultSyncing: boolean;
  onClose: () => void;
  onSelectHome: () => void;
  onSelectFavorites: () => void;
  onSelectCategory: (slug: string) => void;
  onNewCategory: () => void;
  onOpenScanQr: () => void;
  onImportClick: () => void;
  onSyncNow: () => void;
  onLockVault: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

const SOCIAL_HANDLES = [
  {
    name: 'GitHub',
    handle: '@debapriyo007',
    href: 'https://github.com/debapriyo007',
    icon: GithubIcon,
  },
  {
    name: 'X',
    handle: '@Debapri28540147',
    href: 'https://x.com/Debapri28540147',
    icon: NewTwitterIcon,
  },
  {
    name: 'Instagram',
    handle: '@debu_21_21',
    href: 'https://www.instagram.com/debu_21_21',
    icon: InstagramIcon,
  },
] as const;

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  categories,
  activeCategory,
  starredOnly,
  categoryCounts,
  totalLinksCount,
  starredCount,
  onClose,
  onSelectHome,
  onSelectFavorites,
  onSelectCategory,
  onNewCategory,
}) => {
  const [closingSpin, setClosingSpin] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setClosingSpin(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleAnimatedClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleAnimatedClose = () => {
    playRetroClick();
    setClosingSpin(true);
    window.setTimeout(() => {
      onClose();
    }, 110);
  };

  return (
    <div
      role="dialog"
      aria-modal={isOpen ? 'true' : undefined}
      aria-label="Mobile navigation menu"
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 md:hidden transition-visibility duration-300 ${
        isOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
      }`}
    >
      {/* Animated Dimmed Backdrop */}
      <div
        onClick={handleAnimatedClose}
        className={`absolute inset-0 bg-zinc-950/45 dark:bg-black/72 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Animated Slide-In Left Navigation Drawer */}
      <aside
        className={`relative z-10 h-[100dvh] w-[82vw] max-w-[312px] bg-white border-r border-zinc-200 shadow-[18px_0_48px_rgba(15,23,42,0.18)] dark:bg-[#0B0C11] dark:border-white/[0.09] dark:shadow-[18px_0_48px_rgba(0,0,0,0.92)] flex flex-col transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Drawer Header with Animated Cross Button */}
        <div className="relative px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3.5 border-b border-zinc-200 bg-zinc-50 dark:border-white/[0.07] dark:bg-[#0E0F15] flex items-center justify-between gap-2 shrink-0">
          <NavbarFairyLights variant="sidebar" />
          <LinkHubLogo size="md" />

          <button
            type="button"
            onClick={handleAnimatedClose}
            aria-label="Close navigation menu"
            className="w-9 h-9 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-700 hover:text-[#d97706] dark:bg-[#17171F] dark:hover:bg-[#22222C] dark:border-white/[0.1] hover:border-[#ff9000]/50 dark:text-zinc-200 dark:hover:text-[#ff9000] flex items-center justify-center cursor-pointer transition-colors"
          >
            <span
              className={`inline-flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                closingSpin
                  ? 'rotate-180 scale-75 opacity-60'
                  : isOpen
                    ? 'rotate-0 scale-100 opacity-100'
                    : '-rotate-90 scale-75 opacity-0'
              }`}
            >
              <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2.2} />
            </span>
          </button>
        </div>

        {/* Scrollable Drawer Body (Navigation + Categories + Bottom App/Social Footer) */}
        <div className="flex-1 overflow-y-auto overscroll-contain flex flex-col">
          <div className="p-3.5 space-y-4 flex-1">
            {/* Primary Navigation */}
            <div className="space-y-1">
              <div className="px-2 pb-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                Navigation
              </div>

              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onSelectHome();
                  onClose();
                }}
                className={`w-full h-10 px-3 rounded-lg flex items-center justify-between gap-2 text-[13px] transition-colors cursor-pointer border ${
                  activeCategory === 'all' && !starredOnly
                    ? 'bg-[#ff9000] border-[#ff9000] text-black font-bold'
                    : 'bg-transparent border-transparent text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.05] font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <HugeiconsIcon
                    icon={Home08Icon}
                    size={17}
                    strokeWidth={2}
                    className={
                      activeCategory === 'all' && !starredOnly
                        ? 'text-black shrink-0'
                        : 'text-[#ff9000] shrink-0'
                    }
                  />
                  <span className="truncate">Home</span>
                </span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md ${
                    activeCategory === 'all' && !starredOnly
                      ? 'bg-black/20 text-black font-bold'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-[#17171F] dark:text-zinc-400'
                  }`}
                >
                  {totalLinksCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onSelectCategory('all');
                  onClose();
                }}
                className="w-full h-10 px-3 rounded-lg flex items-center justify-between gap-2 text-[13px] font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <HugeiconsIcon
                    icon={FolderOpenIcon}
                    size={17}
                    strokeWidth={1.9}
                    className="text-[#ff9000] shrink-0"
                  />
                  <span className="truncate">All Links</span>
                </span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-zinc-100 text-zinc-600 dark:bg-[#17171F] dark:text-zinc-400">
                  {totalLinksCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onSelectFavorites();
                  onClose();
                }}
                className={`w-full h-10 px-3 rounded-lg flex items-center justify-between gap-2 text-[13px] transition-colors cursor-pointer border ${
                  activeCategory === 'starred' || starredOnly
                    ? 'bg-[#ff9000] border-[#ff9000] text-black font-bold'
                    : 'bg-transparent border-transparent text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.05] font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <HugeiconsIcon
                    icon={FavouriteIcon}
                    size={17}
                    strokeWidth={2}
                    className={
                      activeCategory === 'starred' || starredOnly
                        ? 'text-black [&_path]:fill-current shrink-0'
                        : 'text-[#ff9000] [&_path]:fill-current shrink-0'
                    }
                  />
                  <span className="truncate">Favorites</span>
                </span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md ${
                    activeCategory === 'starred' || starredOnly
                      ? 'bg-black/20 text-black font-bold'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-[#17171F] dark:text-zinc-400'
                  }`}
                >
                  {starredCount}
                </span>
              </button>
            </div>

            {/* Categories List */}
            <div className="space-y-1">
              <div className="px-2 pb-1 flex items-center justify-between">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                  Categories ({categories.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onClose();
                    onNewCategory();
                  }}
                  aria-label="Create category from menu"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#d97706] hover:text-[#b45309] dark:text-[#ff9000] dark:hover:text-[#ffa826] cursor-pointer"
                >
                  <HugeiconsIcon icon={FileAddIcon} size={13.5} strokeWidth={2} />
                  <span>New</span>
                </button>
              </div>

              <div className="space-y-0.5">
                {categories.map((cat) => {
                  const isActive = activeCategory === cat.slug && !starredOnly;
                  const count = categoryCounts[cat.slug] || 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        onSelectCategory(cat.slug);
                        onClose();
                      }}
                      className={`w-full h-9.5 px-3 rounded-lg flex items-center justify-between gap-2 text-[12.5px] transition-colors cursor-pointer border ${
                        isActive
                          ? 'bg-[#ff9000]/16 border-[#ff9000]/45 text-[#b45309] dark:text-[#ff9000] font-semibold'
                          : 'bg-transparent border-transparent text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/[0.05] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <CategoryIcon
                          name={cat.icon || cat.slug}
                          size={16}
                          className="text-[#ff9000] shrink-0"
                        />
                        <span className="truncate">{formatCategoryName(cat.name)}</span>
                      </span>
                      <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Drawer Footer: App Logo & Follow Social Handles */}
          <footer
            aria-label="About LinkHub"
            className="mt-auto border-t border-zinc-200 bg-zinc-50 dark:border-white/[0.08] dark:bg-[#090A0E] px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <LinkHubLogo size="sm" />
              <span className="font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-white border border-zinc-200 text-zinc-700 dark:bg-[#17171F] dark:border-white/[0.09] dark:text-zinc-300">
                v{LINKHUB_APP_VERSION}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                Follow Us
              </div>
              <div className="flex items-center gap-1.5">
                {SOCIAL_HANDLES.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${social.name} (${social.handle})`}
                    aria-label={`Follow on ${social.name} ${social.handle}`}
                    className="w-9 h-9 rounded-lg bg-white hover:bg-[#ff9000] border border-zinc-200 hover:border-[#ff9000] text-zinc-600 hover:text-black dark:bg-[#14151D] dark:border-white/[0.09] dark:text-zinc-300 flex items-center justify-center transition-colors"
                  >
                    <HugeiconsIcon icon={social.icon} size={17} strokeWidth={1.9} className="shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          </footer>
        </div>
      </aside>
    </div>
  );
};
