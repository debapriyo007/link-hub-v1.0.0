import React, { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  CheckmarkCircle02Icon,
  PaintBoardIcon,
  SnowflakeIcon,
} from '@hugeicons/core-free-icons';
import {
  APP_THEMES,
  AppThemeDefinition,
  AppThemeId,
} from '../utils/appThemes.ts';
import { useAppTheme } from './AppThemeProvider.tsx';
import { LinkHubCompactLogo, LinkHubLogo } from './LinkHubLogo.tsx';
import { playRetroClick, playRetroBeep } from '../utils/sound.ts';
import { ToastVariant } from './ui/Toast.tsx';

interface ThemeGalleryPanelProps {
  onShowToast?: (message: string, variant?: ToastVariant) => void;
  compact?: boolean;
}

const ThemeMiniPreview: React.FC<{ theme: AppThemeDefinition }> = ({ theme }) => {
  const isWinter = theme.id === 'winter';

  return (
    <div
      className="relative w-full h-[132px] rounded-lg overflow-hidden border border-white/[0.1] select-none"
      style={{
        backgroundColor: theme.backgroundHex,
        backgroundImage: isWinter
          ? 'radial-gradient(ellipse 85% 75% at 80% 10%, rgba(56, 189, 248, 0.34) 0%, rgba(14, 116, 144, 0.14) 48%, rgba(4, 10, 20, 1) 100%)'
          : 'radial-gradient(ellipse 85% 75% at 80% 10%, rgba(255, 144, 0, 0.24) 0%, rgba(120, 62, 10, 0.1) 48%, rgba(10, 10, 12, 1) 100%)',
      }}
    >
      {/* Subtle crystalline snow speckles inside Winter Frost preview card */}
      {isWinter && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="absolute top-3 left-[18%] w-1 h-1 rounded-full bg-white/80 shadow-[0_0_4px_#bae6fd]" />
          <span className="absolute top-6 left-[64%] w-1.5 h-1.5 rounded-full bg-[#e0f2fe]/70 shadow-[0_0_5px_#7dd3fc]" />
          <span className="absolute top-12 left-[42%] w-1 h-1 rounded-full bg-white/60" />
          <span className="absolute top-9 right-6 w-1 h-1 rounded-full bg-[#bae6fd]/80" />
          <span className="absolute bottom-7 left-[28%] w-1 h-1 rounded-full bg-[#e0f2fe]/55" />
          <span className="absolute bottom-11 right-[24%] w-1.5 h-1.5 rounded-full bg-white/50 shadow-[0_0_4px_#7dd3fc]" />
        </div>
      )}

      {/* Mini browser app frame */}
      <div className="relative z-10 h-full p-2.5 flex flex-col justify-between">
        {/* Top bar with real theme logo */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-md overflow-hidden border border-white/[0.14] shrink-0 shadow-sm">
              <LinkHubCompactLogo forceTheme={theme.id} alt={theme.name} />
            </div>
            <LinkHubLogo size="sm" forceTheme={theme.id} className="scale-[0.82] origin-left" />
          </div>

          <span
            className="h-5 px-2 rounded-[5px] text-[10px] font-bold inline-flex items-center shrink-0 shadow-sm"
            style={{
              backgroundColor: theme.accentHex,
              color: theme.foregroundOnAccent,
            }}
          >
            + Add
          </span>
        </div>

        {/* Mini sidebar + card skeleton */}
        <div className="flex items-end gap-2">
          <div
            className="w-14 h-[54px] rounded-md border border-white/[0.08] p-1.5 flex flex-col gap-1.5 shrink-0"
            style={{ backgroundColor: theme.surfaceHex }}
          >
            <span
              className="w-full h-2 rounded-sm opacity-90"
              style={{ backgroundColor: theme.accentHex }}
            />
            <span className="w-4/5 h-1.5 rounded-sm bg-white/20" />
            <span className="w-3/5 h-1.5 rounded-sm bg-white/15" />
          </div>

          <div className="flex-1 grid grid-cols-2 gap-1.5">
            {[0, 1].map((cardIdx) => (
              <div
                key={cardIdx}
                className="h-[54px] rounded-md border border-white/[0.09] p-1.5 flex flex-col justify-between"
                style={{
                  backgroundColor: isWinter
                    ? 'rgba(12, 26, 46, 0.88)'
                    : 'rgba(24, 24, 27, 0.88)',
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="w-3.5 h-3.5 rounded-[4px] opacity-85"
                    style={{
                      backgroundColor: cardIdx === 0 ? theme.accentHex : 'rgba(255,255,255,0.16)',
                    }}
                  />
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: cardIdx === 0 ? theme.accentSecondaryHex : 'rgba(255,255,255,0.18)',
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <span className="block w-4/5 h-1.5 rounded-full bg-white/60" />
                  <span className="block w-3/5 h-1 rounded-full bg-white/20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ThemeGalleryPanel: React.FC<ThemeGalleryPanelProps> = ({
  onShowToast,
  compact = false,
}) => {
  const {
    appTheme,
    setAppTheme,
    winterSnowEnabled,
    setWinterSnowEnabled,
    replaySantaFlyby,
  } = useAppTheme();
  const [selectedThemeId, setSelectedThemeId] = useState<AppThemeId>(appTheme);

  // Keep staged selection in sync if theme changes externally (e.g. another tab)
  useEffect(() => {
    setSelectedThemeId(appTheme);
  }, [appTheme]);

  const selectedTheme =
    APP_THEMES.find((theme) => theme.id === selectedThemeId) ?? APP_THEMES[0];
  const hasPendingChange = selectedThemeId !== appTheme;

  const handleApplyTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!hasPendingChange) return;
    playRetroBeep();
    const rect = event.currentTarget.getBoundingClientRect();
    setAppTheme(selectedThemeId, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    onShowToast?.(`${selectedTheme.name} theme applied`, 'success');
  };

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Theme Cards Grid */}
      <div className={`grid grid-cols-1 ${compact ? 'gap-3.5' : 'sm:grid-cols-2 gap-4'}`}>
        {APP_THEMES.map((theme) => {
          const isSelected = selectedThemeId === theme.id;
          const isActive = appTheme === theme.id;
          const isWinter = theme.id === 'winter';

          return (
            <button
              key={theme.id}
              type="button"
              data-theme-card={theme.id}
              aria-pressed={isSelected}
              onClick={() => {
                playRetroClick();
                setSelectedThemeId(theme.id);
              }}
              className={`group text-left rounded-xl p-3.5 flex flex-col gap-3 transition-all duration-200 cursor-pointer border ${
                isSelected
                  ? isWinter
                    ? 'bg-[#0b1b30]/90 border-[#38bdf8] shadow-[0_0_0_1px_rgba(56,189,248,0.45),0_12px_28px_rgba(2,8,20,0.65)]'
                    : 'bg-[#191920] border-[#ff9000] shadow-[0_0_0_1px_rgba(255,144,0,0.45),0_12px_28px_rgba(0,0,0,0.55)]'
                  : 'bg-[#15151a]/80 hover:bg-[#191920] border-white/[0.09] hover:border-white/[0.22]'
              }`}
            >
              <ThemeMiniPreview theme={theme} />

              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-title text-[14.5px] font-bold text-white leading-snug">
                        {theme.name}
                      </span>
                      {isActive && (
                        <span
                          className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide"
                          style={{ color: theme.accentHex }}
                        >
                          <HugeiconsIcon icon={CheckmarkCircle02Icon} size={13} strokeWidth={2.2} />
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-medium text-zinc-400 mt-0.5">
                      {theme.tagline}
                    </div>
                  </div>

                  {/* Color swatch dots */}
                  <div className="flex items-center -space-x-1 shrink-0 pt-0.5" aria-hidden="true">
                    {theme.previewSwatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-3.5 h-3.5 rounded-full border border-white/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">
                  {theme.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Explicit Apply Theme Action Bar */}
      <div className="rounded-xl bg-[#15151a]/80 border border-white/[0.09] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: selectedTheme.accentHex }}
            />
            <span className="font-title text-[13.5px] font-bold text-white truncate">
              {hasPendingChange
                ? `Ready to apply ${selectedTheme.name}`
                : `${selectedTheme.name} is currently active`}
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
            {hasPendingChange
              ? 'Click Apply Theme to switch the interface, logo, and ambient effects.'
              : 'Select another theme card above to preview and apply it.'}
          </p>
        </div>

        <button
          type="button"
          data-apply-theme-btn="true"
          disabled={!hasPendingChange}
          onClick={handleApplyTheme}
          className={`font-title h-9.5 px-5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-all ${
            hasPendingChange
              ? 'cursor-pointer active:scale-[0.98] shadow-md hover:brightness-110'
              : 'cursor-not-allowed bg-white/[0.06] text-zinc-500 border border-white/[0.08]'
          }`}
          style={
            hasPendingChange
              ? {
                  backgroundColor: selectedTheme.accentHex,
                  color: selectedTheme.foregroundOnAccent,
                }
              : undefined
          }
        >
          <HugeiconsIcon
            icon={hasPendingChange ? PaintBoardIcon : CheckmarkCircle02Icon}
            size={15}
            strokeWidth={2}
          />
          <span>{hasPendingChange ? 'Apply Theme' : 'Applied'}</span>
        </button>
      </div>

      {/* Winter Snowfall Effect Toggle + Replay Santa Flyby */}
      <div className="rounded-xl bg-[#15151a]/80 border border-white/[0.09] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className={`mt-0.5 inline-flex items-center justify-center shrink-0 transition-colors ${
                winterSnowEnabled && appTheme === 'winter' ? 'text-[#38bdf8]' : 'text-zinc-500'
              }`}
            >
              <HugeiconsIcon icon={SnowflakeIcon} size={20} strokeWidth={1.85} />
            </span>
            <div className="min-w-0">
              <div className="font-title text-[13.5px] font-bold text-white leading-snug">
                Winter Snowfall Animation
              </div>
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                Layered falling snow, crystal flakes, and a short Santa sleigh flyby while Winter Frost is active.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={winterSnowEnabled}
            aria-label="Winter Snowfall Animation"
            onClick={() => {
              playRetroClick();
              setWinterSnowEnabled(!winterSnowEnabled);
            }}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 cursor-pointer shrink-0 ${
              winterSnowEnabled
                ? 'bg-[#ff9000] shadow-[0_0_12px_rgba(255,144,0,0.35)]'
                : 'bg-zinc-800 border border-white/[0.1]'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full transition-transform duration-200 ${
                winterSnowEnabled ? 'translate-x-5 bg-[#04101f]' : 'translate-x-0 bg-zinc-400'
              }`}
            />
          </button>
        </div>

        {appTheme === 'winter' && (
          <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3">
            <span className="text-xs text-zinc-400">
              Want to see Santa and his reindeer glide across the sky again?
            </span>
            <button
              type="button"
              data-replay-santa-btn="true"
              onClick={() => {
                playRetroBeep();
                replaySantaFlyby();
              }}
              className="h-8 px-3.5 rounded-lg bg-[#38bdf8]/15 hover:bg-[#38bdf8]/25 border border-[#38bdf8]/40 text-[#7dd3fc] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
            >
              Replay Santa Flyby
            </button>
          </div>
        )}
      </div>

      {/* Extensibility Footer Note */}
      <p className="text-[11.5px] text-zinc-500 px-0.5 leading-relaxed">
        Themes are saved to this browser and never change automatically. Future seasonal themes can be added directly to this gallery.
      </p>
    </div>
  );
};
