import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { AudioWave01Icon, RefreshIcon } from '@hugeicons/core-free-icons';
import { playRetroClick } from '../../utils/sound.ts';

interface MobileSyncBannerProps {
  isSyncing: boolean;
  onSyncNow: () => void;
}

export const MobileSyncBanner: React.FC<MobileSyncBannerProps> = React.memo(
  ({ isSyncing, onSyncNow }) => {
    return (
      <section
        aria-label="Vault synchronization"
        className="w-full rounded-[18px] bg-[#17171D] border border-[#2B2B35] px-3.5 py-3 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            aria-hidden="true"
            className="w-9 h-9 rounded-xl bg-[#201D2A] border border-[#8B5CF6]/25 text-[#A855F7] flex items-center justify-center shrink-0"
          >
            <HugeiconsIcon
              icon={AudioWave01Icon}
              size={20}
              strokeWidth={2.1}
              className={isSyncing ? 'animate-pulse' : ''}
            />
          </div>

          <div className="min-w-0">
            <div className="font-title text-[13px] font-bold text-white leading-tight truncate">
              Keep your links in sync
            </div>
            <div className="text-[11px] text-[#A5A5B5] leading-tight mt-0.5 truncate">
              {isSyncing ? 'Syncing your vault...' : 'Across all your devices'}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={isSyncing}
          onClick={() => {
            playRetroClick();
            onSyncNow();
          }}
          className="h-9 px-3.5 rounded-full bg-[#202027] hover:bg-[#272731] border border-[#FF9500]/55 text-[#FF9500] text-[12px] font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shrink-0 disabled:opacity-70"
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            size={14}
            strokeWidth={2.1}
            className={isSyncing ? 'animate-spin' : ''}
          />
          <span className="whitespace-nowrap">{isSyncing ? 'Syncing' : 'Sync Now'}</span>
        </button>
      </section>
    );
  }
);
