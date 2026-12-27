import React, { useId } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkCircle02Icon, SnowflakeIcon } from '@hugeicons/core-free-icons';
import {
  APP_THEMES,
  AppThemeDefinition,
  DEFAULT_WINTER_SNOW_INTENSITY,
  getWinterSnowIntensityLabel,
} from '../utils/appThemes.ts';
import { useAppTheme } from './AppThemeProvider.tsx';
import { LinkHubCompactLogo, LinkHubLogo } from './LinkHubLogo.tsx';
import { playRetroClick, playRetroBeep } from '../utils/sound.ts';
import { ToastVariant } from './ui/Toast.tsx';

interface ThemeGalleryPanelProps {
  onShowToast?: (message: string, variant?: ToastVariant) => void;
  compact?: boolean;
}

const ThemeMiniPreview: React.FC<{
  theme: AppThemeDefinition;
  showFestiveEffects: boolean;
}> = ({ theme, showFestiveEffects }) => {
  return (
    <div
      className="relative w-full h-[144px] rounded-lg overflow-hidden border border-white/[0.1] select-none"
      style={{
        backgroundColor: theme.backgroundHex,
        backgroundImage:
          'radial-gradient(ellipse 85% 75% at 80% 10%, rgba(255, 144, 0, 0.24) 0%, rgba(120, 62, 10, 0.1) 48%, rgba(10, 10, 12, 1) 100%)',
      }}
    >
      {/* Subtle warm holiday speckles when Winter & Holiday Effects are active */}
      {showFestiveEffects && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="absolute top-3 left-[18%] w-1 h-1 rounded-full bg-white/80 shadow-[0_0_4px_#fde68a]" />
          <span className="absolute top-6 left-[64%] w-1.5 h-1.5 rounded-full bg-[#e0f2fe]/70 shadow-[0_0_5px_#fbbf24]" />
          <span className="absolute top-12 left-[42%] w-1 h-1 rounded-full bg-white/60" />
          <span className="absolute top-9 right-6 w-1 h-1 rounded-full bg-[#bae6fd]/80" />
          <span className="absolute bottom-7 left-[28%] w-1 h-1 rounded-full bg-[#e0f2fe]/55" />
          <span className="absolute bottom-11 right-[24%] w-1.5 h-1.5 rounded-full bg-white/50 shadow-[0_0_4px_#fbbf24]" />
        </div>
      )}

      {/* Mini browser app frame */}
      <div className="relative z-10 h-full p-3 flex flex-col justify-between">
        {/* Top bar with live compact Lh logo + full LinkHub wordmark */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 pt-1">
            <div className="relative w-7 h-7 rounded-md border border-white/[0.14] shrink-0 shadow-sm overflow-visible">
              <LinkHubCompactLogo
                forceEffects={showFestiveEffects}
                hatSize="sm"
                className="rounded-[5px]"
                alt={theme.name}
              />
            </div>
            <LinkHubLogo
              size="sm"
              forceTheme="default"
              forceEffects={showFestiveEffects}
              className="scale-[0.86] origin-left"
            />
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
            className="w-16 h-[58px] rounded-md border border-white/[0.08] p-1.5 flex flex-col gap-1.5 shrink-0"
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
                className="h-[58px] rounded-md border border-white/[0.09] p-1.5 flex flex-col justify-between"
                style={{ backgroundColor: 'rgba(24, 24, 27, 0.88)' }}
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
                      backgroundColor:
                        cardIdx === 0 ? theme.accentSecondaryHex : 'rgba(255,255,255,0.18)',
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
    winterSnowEnabled,
    winterSnowIntensity,
    setWinterSnowState,
    amberWinterEffectsEnabled,
    setAmberWinterEffectsEnabled,
    winterEffectsEnabled,
    flushSnowPreferences,
    replaySantaFlyby,
  } = useAppTheme();

  const sliderId = useId();
  const activeTheme = APP_THEMES[0];
  const isSnowfallActive = winterEffectsEnabled && winterSnowEnabled;
  const displayedIntensity = isSnowfallActive ? winterSnowIntensity : 0;

  const handleToggleHolidayEffects = () => {
    playRetroClick();
    const next = !amberWinterEffectsEnabled;
    setAmberWinterEffectsEnabled(next);
    onShowToast?.(
      next
        ? 'Winter & holiday effects enabled'
        : 'Winter & holiday effects disabled',
      'success'
    );
  };

  const handleToggleSnowfall = () => {
    playRetroClick();
    if (!amberWinterEffectsEnabled) {
      const nextIntensity =
        winterSnowIntensity === 0 ? DEFAULT_WINTER_SNOW_INTENSITY : winterSnowIntensity;
      setAmberWinterEffectsEnabled(true);
      setWinterSnowState(true, nextIntensity, { flush: true });
      onShowToast?.('Winter & holiday effects and snowfall enabled', 'success');
      return;
    }

    const nextEnabled = !winterSnowEnabled;
    const nextIntensity =
      nextEnabled && winterSnowIntensity === 0
        ? DEFAULT_WINTER_SNOW_INTENSITY
        : winterSnowIntensity;
    setWinterSnowState(nextEnabled, nextIntensity, { flush: true });
    onShowToast?.(
      nextEnabled ? 'Snowfall animation enabled' : 'Snowfall animation disabled',
      'success'
    );
  };

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Single Active Theme Showcase Card: Obsidian Amber */}
      <div
        data-theme-card={activeTheme.id}
        className="rounded-xl p-3.5 sm:p-4 flex flex-col gap-3.5 bg-[#191920] border border-[#ff9000]/45 shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
      >
        <ThemeMiniPreview
          theme={activeTheme}
          showFestiveEffects={amberWinterEffectsEnabled}
        />

        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-title text-[15px] font-bold text-white leading-snug">
                  {activeTheme.name}
                </span>
                <span
                  className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide"
                  style={{ color: activeTheme.accentHex }}
                >
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={13} strokeWidth={2.2} />
                  Active
                </span>
              </div>
              <div className="text-[11px] font-medium text-zinc-400 mt-0.5">
                {activeTheme.tagline}
              </div>
            </div>

            {/* Palette swatch dots */}
            <div className="flex items-center -space-x-1 shrink-0 pt-0.5" aria-hidden="true">
              {activeTheme.previewSwatches.map((hex, i) => (
                <span
                  key={i}
                  className="w-3.5 h-3.5 rounded-full border border-white/25"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            {activeTheme.description}
          </p>
        </div>
      </div>

      {/* Holiday & Snowfall Effects Controls */}
      <div className="rounded-xl bg-[#15151a]/80 border border-white/[0.09] p-4 space-y-4">
        {/* Toggle 1: Winter & Holiday Effects */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className={`mt-0.5 inline-flex items-center justify-center shrink-0 transition-colors ${
                amberWinterEffectsEnabled ? 'text-[#ff9000]' : 'text-zinc-500'
              }`}
            >
              <HugeiconsIcon icon={SnowflakeIcon} size={20} strokeWidth={1.85} />
            </span>
            <div className="min-w-0">
              <div className="font-title text-[13.5px] font-bold text-white leading-snug">
                Winter &amp; Holiday Effects
              </div>
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                Enable card snow caps, fairy lights, Santa-hat logos (full &amp; collapsed sidebar), lock-screen Christmas glow, and Santa sleigh flyby.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            data-amber-winter-effects-toggle="true"
            aria-checked={amberWinterEffectsEnabled}
            aria-label="Winter & Holiday Effects"
            onClick={handleToggleHolidayEffects}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 cursor-pointer shrink-0 ${
              amberWinterEffectsEnabled
                ? 'bg-[#ff9000] shadow-[0_0_12px_rgba(255,144,0,0.4)]'
                : 'bg-zinc-800 border border-white/[0.1]'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full transition-transform duration-200 ${
                amberWinterEffectsEnabled ? 'translate-x-5 bg-black' : 'translate-x-0 bg-zinc-400'
              }`}
            />
          </button>
        </div>

        {/* Toggle 2: Snowfall Animation (Always visible for quick access) */}
        <div className="pt-3.5 border-t border-white/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className={`mt-0.5 inline-flex items-center justify-center shrink-0 transition-colors ${
                isSnowfallActive ? 'text-[#ff9000]' : 'text-zinc-500'
              }`}
            >
              <HugeiconsIcon icon={SnowflakeIcon} size={20} strokeWidth={1.85} />
            </span>
            <div className="min-w-0">
              <div className="font-title text-[13.5px] font-bold text-white leading-snug">
                Snowfall Animation
              </div>
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                {amberWinterEffectsEnabled
                  ? 'Toggle layered falling snow and spinning crystal flakes.'
                  : 'Turn on to enable falling snow along with holiday effects.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            data-snowfall-animation-toggle="true"
            aria-checked={isSnowfallActive}
            aria-label="Snowfall Animation"
            onClick={handleToggleSnowfall}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 cursor-pointer shrink-0 ${
              isSnowfallActive
                ? 'bg-[#ff9000] shadow-[0_0_12px_rgba(255,144,0,0.35)]'
                : 'bg-zinc-800 border border-white/[0.1]'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full transition-transform duration-200 ${
                isSnowfallActive ? 'translate-x-5 bg-black' : 'translate-x-0 bg-zinc-400'
              }`}
            />
          </button>
        </div>

        {/* Snowfall Quantity Slider & Presets (visible when holiday effects are ON) */}
        {winterEffectsEnabled && (
          <div className="pt-3.5 border-t border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={sliderId} className="text-xs font-semibold text-zinc-200">
                Snowfall Quantity
              </label>
              <span
                data-snow-intensity-readout="true"
                className="text-xs font-semibold tabular-nums text-[#fbbf24]"
              >
                {isSnowfallActive && winterSnowIntensity > 0
                  ? `${getWinterSnowIntensityLabel(winterSnowIntensity)} · ${winterSnowIntensity}%`
                  : 'Paused'}
              </span>
            </div>

            <div className="space-y-2">
              <input
                id={sliderId}
                type="range"
                min={0}
                max={100}
                step={5}
                data-snow-intensity-slider="true"
                aria-label="Snowfall quantity"
                value={displayedIntensity}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setWinterSnowState(next > 0, next);
                }}
                onPointerUp={() => flushSnowPreferences()}
                onMouseUp={() => flushSnowPreferences()}
                onTouchEnd={() => flushSnowPreferences()}
                onKeyUp={() => flushSnowPreferences()}
                onBlur={() => flushSnowPreferences()}
                className="winter-snow-slider winter-snow-slider-amber w-full cursor-pointer"
                style={
                  {
                    '--slider-fill': `${displayedIntensity}%`,
                  } as React.CSSProperties
                }
              />

              <div className="flex items-center justify-between gap-1 text-[10.5px] font-medium">
                {[
                  { label: 'Off', value: 0 },
                  { label: 'Light', value: 25 },
                  { label: 'Gentle', value: 50 },
                  { label: 'Lush', value: 75 },
                  { label: 'Blizzard', value: 100 },
                ].map((preset) => {
                  const active = Math.abs(displayedIntensity - preset.value) <= 10;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        setWinterSnowState(preset.value > 0, preset.value, { flush: true });
                      }}
                      className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                        active
                          ? 'text-[#fbbf24] font-semibold'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Santa Sleigh Flyby Replay Action */}
        {winterEffectsEnabled && (
          <div className="pt-3.5 border-t border-white/[0.08] flex items-center justify-between gap-3">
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
              className="h-8 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 border bg-[#ff9000]/16 hover:bg-[#ff9000]/26 border-[#ff9000]/45 text-[#fbbf24]"
            >
              Replay Santa Flyby
            </button>
          </div>
        )}
      </div>

      {/* Footer Note */}
      <p className="text-[11.5px] text-zinc-500 px-0.5 leading-relaxed">
        Winter &amp; holiday effects turn on automatically during the winter season (Dec–Feb) and stay saved to your preference whenever you toggle them on or off.
      </p>
    </div>
  );
};
