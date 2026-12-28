import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Upload } from 'lucide-react';
import { BsBookmarks } from 'react-icons/bs';
import { PiBookmarkSimpleDuotone } from 'react-icons/pi';
import { TbBookmarksOff } from 'react-icons/tb';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Cancel01Icon,
  LockSync01Icon,
} from '@hugeicons/core-free-icons';
import { Category, LinkItem, UserProfile } from '../../types.ts';
import { PaginationMeta } from '../../utils/pagination.ts';
import { playRetroClick } from '../../utils/sound.ts';
import { PaginationBar } from '../PaginationBar.tsx';
import { Button } from '../ui/Button.tsx';
import { ToastVariant } from '../ui/Toast.tsx';
import { MobileHeader } from './MobileHeader.tsx';
import { MobileCategoriesSection } from './MobileCategoriesSection.tsx';
import { MobileBookmarkCard } from './MobileBookmarkCard.tsx';
import { MobileBottomNav, MobileNavTab } from './MobileBottomNav.tsx';
import { MobileSearchScreen } from './MobileSearchScreen.tsx';
import { MobileCategoriesSheet } from './MobileCategoriesSheet.tsx';
import { MobileDrawer } from './MobileDrawer.tsx';

interface MobileAppShellProps {
  user: UserProfile;
  categories: Category[];
  searchableLinks: LinkItem[];
  filteredLinks: LinkItem[];
  paginatedLinks: LinkItem[];
  paginationMeta: PaginationMeta;
  activeCategory: string;
  activeTag: string | null;
  starredOnly: boolean;
  isSettingsOpen: boolean;
  categoryCounts: Record<string, number>;
  totalLinksCount: number;
  starredCount: number;
  privateCategorySlugs: Set<string>;
  unlockedPrivateSlugs: Set<string>;
  vaultSyncing: boolean;
  lastSyncedAt: number | null;
  onOpenMobileSidebar: () => void;
  onSelectCategory: (slug: string) => void;
  onSelectHome: () => void;
  onSelectFavorites: () => void;
  onOpenSettings: () => void;
  onNewCategory: () => void;
  onEditCategory: (cat: Category) => void;
  onDeleteCategory: (cat: Category) => void;
  onShareCategoryQr: (cat: Category) => void;
  onLockPrivateCategory: (slug: string) => void;
  onAddLink: () => void;
  onOpenLink: (link: LinkItem) => void;
  onToggleFavorite: (id: string) => void;
  onEditLink: (link: LinkItem) => void;
  onDeleteLink: (id: string) => void;
  onTagClick: (tag: string) => void;
  onClearTag: () => void;
  onResetFilters: () => void;
  onCopyUrl: (url: string) => void;
  onShowIncognito: (link: LinkItem) => void;
  onShareLinkQr: (link: LinkItem) => void;
  onImportClick: () => void;
  onOpenScanQr: () => void;
  onLockVault: () => void;
  onSyncNow: () => void;
  onChangePhoto: (nextPhotoUrl: string) => Promise<void>;
  onSignOut: () => void;
  onPageChange: (page: number) => void;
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

export const MobileAppShell: React.FC<MobileAppShellProps> = ({
  user,
  categories,
  searchableLinks,
  filteredLinks,
  paginatedLinks,
  paginationMeta,
  activeCategory,
  activeTag,
  starredOnly,
  isSettingsOpen,
  categoryCounts,
  totalLinksCount,
  starredCount,
  privateCategorySlugs,
  unlockedPrivateSlugs,
  vaultSyncing,
  lastSyncedAt,
  onOpenMobileSidebar,
  onSelectCategory,
  onSelectHome,
  onSelectFavorites,
  onOpenSettings,
  onNewCategory,
  onEditCategory,
  onDeleteCategory,
  onShareCategoryQr,
  onLockPrivateCategory,
  onAddLink,
  onOpenLink,
  onToggleFavorite,
  onEditLink,
  onDeleteLink,
  onTagClick,
  onClearTag,
  onResetFilters,
  onCopyUrl,
  onShowIncognito,
  onShareLinkQr,
  onImportClick,
  onOpenScanQr,
  onLockVault,
  onSyncNow,
  onChangePhoto,
  onSignOut,
  onPageChange,
  onShowToast,
  notifications,
  unreadNotificationCount,
  readNotificationIds,
  notificationNowMs,
  onRefreshNotificationClock,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onDismissNotification,
  onClearAllNotifications,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoriesSheetOpen, setCategoriesSheetOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pushedHistoryRef = useRef<'search' | 'categories' | 'drawer' | null>(null);

  // Android hardware/gesture back button integration for mobile sub-screens & drawer
  useEffect(() => {
    const handlePopState = () => {
      if (pushedHistoryRef.current === 'search') {
        pushedHistoryRef.current = null;
        setSearchOpen(false);
      } else if (pushedHistoryRef.current === 'categories') {
        pushedHistoryRef.current = null;
        setCategoriesSheetOpen(false);
      } else if (pushedHistoryRef.current === 'drawer') {
        pushedHistoryRef.current = null;
        setDrawerOpen(false);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openSearchOverlay = useCallback(() => {
    setCategoriesSheetOpen(false);
    setDrawerOpen(false);
    setSearchOpen(true);
    try {
      if (pushedHistoryRef.current !== 'search') {
        window.history.pushState({ linkhubMobileOverlay: 'search' }, '');
        pushedHistoryRef.current = 'search';
      }
    } catch {}
  }, []);

  const closeSearchOverlay = useCallback(() => {
    setSearchOpen(false);
    if (pushedHistoryRef.current === 'search') {
      pushedHistoryRef.current = null;
      try {
        window.history.back();
      } catch {}
    }
  }, []);

  const openCategoriesOverlay = useCallback(() => {
    setSearchOpen(false);
    setDrawerOpen(false);
    setCategoriesSheetOpen(true);
    try {
      if (pushedHistoryRef.current !== 'categories') {
        window.history.pushState({ linkhubMobileOverlay: 'categories' }, '');
        pushedHistoryRef.current = 'categories';
      }
    } catch {}
  }, []);

  const closeCategoriesOverlay = useCallback(() => {
    setCategoriesSheetOpen(false);
    if (pushedHistoryRef.current === 'categories') {
      pushedHistoryRef.current = null;
      try {
        window.history.back();
      } catch {}
    }
  }, []);

  const openDrawer = useCallback(() => {
    setSearchOpen(false);
    setCategoriesSheetOpen(false);
    setDrawerOpen(true);
    try {
      if (pushedHistoryRef.current !== 'drawer') {
        window.history.pushState({ linkhubMobileOverlay: 'drawer' }, '');
        pushedHistoryRef.current = 'drawer';
      }
    } catch {}
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    if (pushedHistoryRef.current === 'drawer') {
      pushedHistoryRef.current = null;
      try {
        window.history.back();
      } catch {}
    }
  }, []);

  const toggleDrawer = useCallback(() => {
    if (drawerOpen) {
      closeDrawer();
    } else {
      openDrawer();
    }
  }, [drawerOpen, openDrawer, closeDrawer]);

  const activeNavTab: MobileNavTab = useMemo(() => {
    if (isSettingsOpen) return 'settings';
    if (categoriesSheetOpen) return 'categories';
    if (activeCategory === 'starred' || starredOnly) return 'favorites';
    return 'home';
  }, [isSettingsOpen, categoriesSheetOpen, activeCategory, starredOnly]);

  const showActivePrivateLock =
    activeCategory !== 'all' &&
    activeCategory !== 'starred' &&
    privateCategorySlugs.has(activeCategory) &&
    unlockedPrivateSlugs.has(activeCategory);

  return (
    <div
      data-testid="mobile-android-shell"
      className="md:hidden min-h-[100dvh] w-full bg-[#F4F4F6] text-zinc-900 dark:bg-[#08090D] dark:text-white flex flex-col font-sans overflow-x-clip transition-colors"
    >
      {/* Top Android Header */}
      <MobileHeader
        user={user}
        allLinks={searchableLinks}
        isMenuOpen={drawerOpen}
        onToggleMenu={toggleDrawer}
        onOpenSearch={openSearchOverlay}
        onOpenSettings={onOpenSettings}
        onOpenScanQr={onOpenScanQr}
        onLockVault={onLockVault}
        onChangePhoto={onChangePhoto}
        onSignOut={onSignOut}
        onOpenLink={onOpenLink}
        onShowToast={onShowToast}
        notifications={notifications}
        unreadNotificationCount={unreadNotificationCount}
        readNotificationIds={readNotificationIds}
        notificationNowMs={notificationNowMs}
        onRefreshNotificationClock={onRefreshNotificationClock}
        onMarkNotificationRead={onMarkNotificationRead}
        onMarkAllNotificationsRead={onMarkAllNotificationsRead}
        onDismissNotification={onDismissNotification}
        onClearAllNotifications={onClearAllNotifications}
      />

      {/* Scrollable Mobile Content Area */}
      <main className="flex-1 w-full px-3.5 pt-3 pb-[118px] flex flex-col gap-4">
        {/* Categories Pill Section */}
        <MobileCategoriesSection
          categories={categories}
          activeCategory={activeCategory}
          starredOnly={starredOnly}
          categoryCounts={categoryCounts}
          totalLinksCount={totalLinksCount}
          starredCount={starredCount}
          onSelectCategory={onSelectCategory}
          onViewAllCategories={openCategoriesOverlay}
          onNewCategory={onNewCategory}
        />

        {/* Optional Active Tag / Unlocked Private Category Quick Bar */}
        {(activeTag || showActivePrivateLock) && (
          <div className="flex items-center flex-wrap gap-2">
            {activeTag && (
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onClearTag();
                }}
                className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[#FF9500]/16 border border-[#FF9500]/45 text-[#b45309] dark:text-[#FF9500] text-xs font-semibold cursor-pointer"
              >
                <span>#{activeTag}</span>
                <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2.4} />
              </button>
            )}

            {showActivePrivateLock && (
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onLockPrivateCategory(activeCategory);
                }}
                className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-white border border-zinc-200 text-zinc-700 dark:bg-[#17171D] dark:border-[#303039] dark:text-zinc-200 hover:text-[#FF9500] text-xs font-semibold cursor-pointer"
              >
                <HugeiconsIcon icon={LockSync01Icon} size={13} className="text-[#FF9500]" />
                <span>Lock Category</span>
              </button>
            )}
          </div>
        )}

        {/* Bookmark Cards Grid (2 Columns on Android Phones >= 345px, 1 Column on 320px) */}
        {filteredLinks.length === 0 ? (
          <div className="w-full glass-panel rounded-lg p-8 sm:p-12 flex flex-col items-center justify-center text-center">
            <div className="mb-5 flex items-center justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-[#ff9000]/35 bg-[#ff9000]/10 dark:border-[#ff9000]/30 dark:bg-[#151519] text-[#d97706] dark:text-[#ff9000]">
                {activeTag || starredOnly ? (
                  <TbBookmarksOff size={26} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <BsBookmarks size={24} aria-hidden="true" />
                )}
              </div>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white tracking-tight mb-1.5">
              No Bookmarks Found
            </h3>
            <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 max-w-sm mb-6 leading-relaxed">
              {activeTag || starredOnly
                ? 'No saved bookmarks match your current search criteria or tags.'
                : 'Your cloud vault is currently empty for this category. Add a link or import your browser bookmarks.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="bordered"
                color="default"
                size="md"
                radius="xl"
                onClick={() => {
                  playRetroClick();
                  onImportClick();
                }}
                startContent={<Upload size={14} />}
              >
                Import Bookmarks
              </Button>
              <Button
                color="primary"
                variant="solid"
                size="md"
                radius="xl"
                onClick={() => {
                  playRetroClick();
                  onAddLink();
                }}
                startContent={<PiBookmarkSimpleDuotone size={16} />}
              >
                Add First Link
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3">
              {paginatedLinks.map((link) => {
                const cat = categories.find((c) => c.slug === link.categorySlug);
                return (
                  <MobileBookmarkCard
                    key={link.id}
                    link={link}
                    category={cat}
                    onOpen={onOpenLink}
                    onToggleFavorite={onToggleFavorite}
                    onEdit={onEditLink}
                    onDelete={onDeleteLink}
                    onTagClick={onTagClick}
                    onCopyUrl={onCopyUrl}
                    onShowIncognito={onShowIncognito}
                    onShareQr={onShareLinkQr}
                  />
                );
              })}
            </div>

            {paginationMeta.totalPages > 1 && (
              <PaginationBar meta={paginationMeta} onPageChange={onPageChange} />
            )}
          </>
        )}
      </main>

      {/* Fixed Bottom Navigation with Floating Center Orange "+" Button */}
      <MobileBottomNav
        activeTab={activeNavTab}
        onSelectHome={() => {
          closeCategoriesOverlay();
          closeSearchOverlay();
          onSelectHome();
        }}
        onSelectFavorites={() => {
          closeCategoriesOverlay();
          closeSearchOverlay();
          onSelectFavorites();
        }}
        onSelectCategories={openCategoriesOverlay}
        onSelectSettings={() => {
          closeCategoriesOverlay();
          closeSearchOverlay();
          onOpenSettings();
        }}
        onAddLink={onAddLink}
      />

      {/* Dedicated Full-Screen Android Search Experience */}
      <MobileSearchScreen
        isOpen={searchOpen}
        links={searchableLinks}
        categories={categories}
        onClose={closeSearchOverlay}
        onOpenLink={onOpenLink}
        onToggleFavorite={onToggleFavorite}
        onCopyUrl={onCopyUrl}
      />

      {/* Dedicated All Categories Sheet ("View All ->" & Bottom Nav "Categories") */}
      <MobileCategoriesSheet
        isOpen={categoriesSheetOpen}
        categories={categories}
        activeCategory={activeCategory}
        starredOnly={starredOnly}
        categoryCounts={categoryCounts}
        totalLinksCount={totalLinksCount}
        starredCount={starredCount}
        unlockedPrivateSlugs={unlockedPrivateSlugs}
        onClose={closeCategoriesOverlay}
        onSelectCategory={onSelectCategory}
        onNewCategory={onNewCategory}
        onEditCategory={onEditCategory}
        onDeleteCategory={onDeleteCategory}
        onShareCategoryQr={onShareCategoryQr}
      />

      {/* Dedicated Animated Mobile Navigation Drawer with App Footer, Social Handles & Version */}
      <MobileDrawer
        isOpen={drawerOpen}
        user={user}
        categories={categories}
        activeCategory={activeCategory}
        starredOnly={starredOnly}
        categoryCounts={categoryCounts}
        totalLinksCount={totalLinksCount}
        starredCount={starredCount}
        vaultSyncing={vaultSyncing}
        onClose={closeDrawer}
        onSelectHome={onSelectHome}
        onSelectFavorites={onSelectFavorites}
        onSelectCategory={onSelectCategory}
        onNewCategory={onNewCategory}
        onOpenScanQr={onOpenScanQr}
        onImportClick={onImportClick}
        onSyncNow={onSyncNow}
        onLockVault={onLockVault}
        onOpenSettings={onOpenSettings}
        onSignOut={onSignOut}
      />
    </div>
  );
};
