import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Home08Icon,
  FavouriteIcon,
  FolderOpenIcon,
  Settings02Icon,
  BookmarkAdd01Icon,
} from '@hugeicons/core-free-icons';
import { playRetroClick } from '../../utils/sound.ts';

export type MobileNavTab = 'home' | 'favorites' | 'categories' | 'settings';

interface MobileBottomNavProps {
  activeTab: MobileNavTab;
  onSelectHome: () => void;
  onSelectFavorites: () => void;
  onSelectCategories: () => void;
  onSelectSettings: () => void;
  onAddLink: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = React.memo(
  ({
    activeTab,
    onSelectHome,
    onSelectFavorites,
    onSelectCategories,
    onSelectSettings,
    onAddLink,
  }) => {
    const renderTabItem = (
      id: MobileNavTab,
      label: string,
      isActive: boolean,
      onClick: () => void,
      icon: React.ReactNode
    ) => (
      <button
        key={id}
        type="button"
        onClick={() => {
          playRetroClick();
          onClick();
        }}
        aria-current={isActive ? 'page' : undefined}
        className={`relative flex flex-col items-center justify-center gap-1 h-[54px] min-w-[44px] rounded-xl transition-colors cursor-pointer select-none ${
          isActive ? 'text-[#d97706] dark:text-[#FF9500]' : 'text-zinc-500 active:text-zinc-950 dark:text-[#A5A5B5] dark:active:text-white'
        }`}
      >
        <span className="flex items-center justify-center">{icon}</span>
        <span
          className={`text-[10.5px] leading-none tracking-[-0.01em] whitespace-nowrap ${
            isActive ? 'font-bold text-[#d97706] dark:text-[#FF9500]' : 'font-medium text-zinc-500 dark:text-[#A5A5B5]'
          }`}
        >
          {label}
        </span>
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute bottom-0 w-9 h-[2.5px] rounded-full bg-[#FF9500] shadow-[0_0_8px_rgba(255,149,0,0.7)]"
          />
        )}
      </button>
    );

    return (
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 inset-x-0 z-40 select-none"
      >
        <div className="relative bg-white/95 border-t border-zinc-200 shadow-[0_-12px_32px_rgba(15,23,42,0.1)] dark:bg-[#14141A]/96 dark:border-white/[0.09] dark:shadow-[0_-12px_36px_rgba(0,0,0,0.88)] backdrop-blur-xl rounded-t-[26px] pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-1.5 px-2 transition-colors">
          {/* Center Floating Orange Bookmark-Add Action Button */}
          <button
            type="button"
            onClick={() => {
              playRetroClick();
              onAddLink();
            }}
            aria-label="Add New Link"
            className="absolute left-1/2 -translate-x-1/2 -top-[16px] w-[54px] h-[54px] rounded-[15px] bg-[#FF9500] hover:bg-[#FFA31A] active:scale-95 text-[#08090D] flex items-center justify-center shadow-[0_6px_24px_rgba(255,149,0,0.42)] ring-[4px] ring-[#F4F4F6] dark:ring-[#08090D] transition-all cursor-pointer z-10"
          >
            <HugeiconsIcon icon={BookmarkAdd01Icon} size={25} strokeWidth={2.25} />
          </button>

          {/* 4 Navigation Items with Dedicated 68px Center Gap for FAB — 100% Hugeicons */}
          <div className="grid grid-cols-[1fr_1fr_68px_1fr_1fr] items-center">
            {renderTabItem(
              'home',
              'Home',
              activeTab === 'home',
              onSelectHome,
              <HugeiconsIcon
                icon={Home08Icon}
                size={21}
                strokeWidth={activeTab === 'home' ? 2.25 : 1.85}
              />
            )}

            {renderTabItem(
              'favorites',
              'Favorites',
              activeTab === 'favorites',
              onSelectFavorites,
              <HugeiconsIcon
                icon={FavouriteIcon}
                size={21}
                strokeWidth={activeTab === 'favorites' ? 2.25 : 1.85}
                className={activeTab === 'favorites' ? '[&_path]:fill-current' : ''}
              />
            )}

            {/* Center Spacer under Floating "+" Button so labels never collide */}
            <div aria-hidden="true" className="w-[68px]" />

            {renderTabItem(
              'categories',
              'Categories',
              activeTab === 'categories',
              onSelectCategories,
              <HugeiconsIcon
                icon={FolderOpenIcon}
                size={21}
                strokeWidth={activeTab === 'categories' ? 2.25 : 1.85}
              />
            )}

            {renderTabItem(
              'settings',
              'Settings',
              activeTab === 'settings',
              onSelectSettings,
              <HugeiconsIcon
                icon={Settings02Icon}
                size={21}
                strokeWidth={activeTab === 'settings' ? 2.25 : 1.85}
              />
            )}
          </div>
        </div>
      </nav>
    );
  }
);
