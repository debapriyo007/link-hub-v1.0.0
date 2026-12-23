import React from 'react';
import {
  Link2,
  PlayCircle,
  Star,
  Folder,
  Users,
} from 'lucide-react';
import { VaultDashboardStats } from '../utils/dashboardMetrics.ts';
import { playRetroClick } from '../utils/sound.ts';

interface DashboardHeroProps {
  userName: string;
  stats: VaultDashboardStats;
  onAddLink: () => void;
  onExploreFeatures: () => void;
  onClickTotalLinks: () => void;
  onClickFavorites: () => void;
  onClickCategories: () => void;
  onClickSharedSpaces: () => void;
}

const SparklineSvg: React.FC<{
  data: number[];
  strokeColor: string;
  gradientId: string;
}> = ({ data, strokeColor, gradientId }) => {
  const width = 68;
  const height = 28;
  const padX = 2;
  const padY = 3;

  const points = data.map((val, idx) => {
    const x = padX + (idx / Math.max(1, data.length - 1)) * (width - padX * 2);
    const y = height - padY - (val / 100) * (height - padY * 2);
    return { x, y };
  });

  // Smooth cubic bezier spline path
  let lineD = '';
  points.forEach((pt, idx) => {
    if (idx === 0) {
      lineD = `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    } else {
      const prev = points[idx - 1];
      const cx = ((prev.x + pt.x) / 2).toFixed(1);
      lineD += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    }
  });

  const last = points[points.length - 1];
  const first = points[0];
  const areaD = `${lineD} L ${last.x.toFixed(1)} ${height} L ${first.x.toFixed(1)} ${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradientId})`} />
      <path
        d={lineD}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const DashboardHero: React.FC<DashboardHeroProps> = React.memo(
  ({
    userName,
    stats,
    onAddLink,
    onExploreFeatures,
    onClickTotalLinks,
    onClickFavorites,
    onClickCategories,
    onClickSharedSpaces,
  }) => {
    const firstName = (userName || 'Vault Member').trim().split(/\s+/)[0] || 'Vault Member';

    const kpiCards = [
      {
        id: 'total-links',
        label: 'Total Links',
        value: stats.totalLinks,
        trend: stats.totalLinksTrend,
        sparkline: stats.totalLinksSparkline,
        icon: Link2,
        strokeColor: '#ff9000',
        iconBg: 'bg-[#ff9000]/16 border-[#ff9000]/30 text-[#ff9000]',
        trendColor: 'text-emerald-400',
        onClick: onClickTotalLinks,
      },
      {
        id: 'favorites',
        label: 'Favorites',
        value: stats.favoritesCount,
        trend: stats.favoritesTrend,
        sparkline: stats.favoritesSparkline,
        icon: Star,
        strokeColor: '#a855f7',
        iconBg: 'bg-[#a855f7]/16 border-[#a855f7]/30 text-[#c084fc]',
        trendColor: 'text-[#c084fc]',
        onClick: onClickFavorites,
      },
      {
        id: 'categories',
        label: 'Categories',
        value: stats.categoriesCount,
        trend: stats.categoriesTrend,
        sparkline: stats.categoriesSparkline,
        icon: Folder,
        strokeColor: '#3b82f6',
        iconBg: 'bg-[#3b82f6]/16 border-[#3b82f6]/30 text-[#60a5fa]',
        trendColor: 'text-emerald-400',
        onClick: onClickCategories,
      },
      {
        id: 'shared-spaces',
        label: 'Shared Spaces',
        value: stats.sharedSpacesCount,
        trend: stats.sharedSpacesTrend,
        sparkline: stats.sharedSpacesSparkline,
        icon: Users,
        strokeColor: '#22c55e',
        iconBg: 'bg-[#22c55e]/16 border-[#22c55e]/30 text-[#4ade80]',
        trendColor: 'text-emerald-400',
        onClick: onClickSharedSpaces,
      },
    ];

    return (
      <section aria-label="Vault overview" className="w-full space-y-4">
        {/* Atmospheric Dusk Hero Banner */}
        <div className="relative w-full rounded-2xl overflow-hidden border border-white/[0.11] shadow-[0_18px_48px_rgba(0,0,0,0.48)]">
          {/* Pure CSS Ambient Dusk Backdrop */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none select-none"
            style={{
              background:
                'var(--hero-ambient-gradient, radial-gradient(ellipse 85% 90% at 85% 20%, rgba(255, 144, 0, 0.22) 0%, rgba(120, 62, 10, 0.12) 45%, rgba(13, 14, 21, 1) 100%))',
            }}
          />

          {/* Measured Left-to-Right Dark Contrast Scrim for Crisp Typography */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(96deg, rgba(13, 14, 21, 0.94) 0%, rgba(16, 17, 26, 0.78) 48%, rgba(20, 18, 28, 0.34) 100%)',
            }}
          />

          {/* Warm Subtle Bottom Rim Scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-16 pointer-events-none bg-gradient-to-t from-[#0d0e15]/75 to-transparent"
          />

          {/* Hero Copy & Primary Actions */}
          <div className="relative z-10 px-5 py-6 sm:px-7 sm:py-7 flex flex-col justify-center">
            <div className="flex items-center gap-2.5 text-xs sm:text-[13px] font-semibold text-[#ff9000] mb-2">
              <span className="w-4 h-[2px] rounded-full bg-[#ff9000] shrink-0" aria-hidden="true" />
              <span>Welcome back, {firstName}!</span>
            </div>

            <h1 className="font-title font-extrabold text-2xl sm:text-3xl lg:text-[34px] text-white tracking-tight leading-[1.12] text-balance max-w-xl">
              Your Digital <span className="text-[#ff9000]">Bookmark</span> Vault
            </h1>

            <p className="mt-2 text-xs sm:text-sm text-zinc-300/90 font-normal tracking-wide">
              Organize &middot; Access &middot; Share &mdash; Anywhere, Anytime
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onAddLink();
                }}
                className="h-10 px-5 rounded-full bg-[#ff9000] hover:bg-[#ffa31a] active:scale-[0.98] text-black text-xs sm:text-[13px] font-bold inline-flex items-center gap-2 shadow-[0_10px_28px_rgba(255,144,0,0.34)] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Link2 size={15} strokeWidth={2.4} />
                <span>Add New Link</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onExploreFeatures();
                }}
                className="h-10 px-4 sm:px-5 rounded-full bg-[#151622]/75 hover:bg-white/[0.12] backdrop-blur-xl border border-white/[0.15] text-zinc-100 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <PlayCircle size={15} strokeWidth={2} className="text-zinc-200" />
                <span>Explore Features</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Statistics Cards Row with Real Metrics & Color-Coded Sparklines */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-3.5">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  playRetroClick();
                  card.onClick();
                }}
                className="group glass-stat-card rounded-2xl p-3.5 text-left flex items-center justify-between gap-2 hover:border-white/[0.18] transition-all cursor-pointer overflow-hidden"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl border flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${card.iconBg}`}
                  >
                    <Icon
                      size={17}
                      strokeWidth={2.1}
                      className={card.id === 'favorites' ? 'fill-current' : ''}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xl sm:text-2xl font-bold text-white tabular-nums leading-none tracking-tight">
                        {card.value}
                      </span>
                      <span
                        className={`sm:hidden text-[10px] font-semibold tabular-nums ${card.trendColor}`}
                      >
                        &uarr;{card.trend}
                      </span>
                    </div>
                    <div className="text-[11px] sm:text-[11.5px] text-zinc-400 font-medium mt-1 whitespace-nowrap">
                      {card.label}
                    </div>
                  </div>
                </div>

                {/* Right-Aligned Trend & Compact Sparkline (sm+) */}
                <div className="hidden sm:flex flex-col items-end justify-between self-stretch shrink-0">
                  <span className={`text-[10.5px] font-semibold tabular-nums ${card.trendColor}`}>
                    &uarr; {card.trend}
                  </span>
                  <div className="mt-1">
                    <SparklineSvg
                      data={card.sparkline}
                      strokeColor={card.strokeColor}
                      gradientId={`spark-${card.id}`}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  }
);
