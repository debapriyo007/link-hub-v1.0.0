import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useAppTheme } from './AppThemeProvider.tsx';

const SantaSleigh3D = lazy(() =>
  import('./three/SantaSleigh3D.tsx').then((m) => ({ default: m.SantaSleigh3D }))
);

interface SnowflakeSpec {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
  blur: number;
}

// Deterministic pseudo-random generator for stable, balanced 3-depth parallax snowfall
function seeded(index: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const SNOWFLAKES: readonly SnowflakeSpec[] = Array.from({ length: 48 }, (_, i) => {
  const layer = i < 12 ? 'fg' : i < 32 ? 'mid' : 'bg';
  const r1 = seeded(i, 1);
  const r2 = seeded(i, 2);
  const r3 = seeded(i, 3);
  const r4 = seeded(i, 4);
  const sign = i % 2 === 0 ? 1 : -1;

  if (layer === 'fg') {
    return {
      left: Number(((i / 12) * 96 + r1 * 4).toFixed(2)),
      size: Number((3.8 + r2 * 2.0).toFixed(2)),
      duration: Number((10 + r3 * 4.5).toFixed(2)),
      delay: Number((-r4 * 14).toFixed(2)),
      drift: Math.round(sign * (22 + r1 * 22)),
      opacity: Number((0.62 + r2 * 0.24).toFixed(2)),
      blur: 0,
    };
  }
  if (layer === 'mid') {
    return {
      left: Number((((i - 12) / 20) * 98 + r1 * 2.5).toFixed(2)),
      size: Number((2.4 + r2 * 1.4).toFixed(2)),
      duration: Number((14 + r3 * 6.0).toFixed(2)),
      delay: Number((-r4 * 20).toFixed(2)),
      drift: Math.round(sign * (14 + r1 * 18)),
      opacity: Number((0.42 + r2 * 0.24).toFixed(2)),
      blur: 0,
    };
  }
  return {
    left: Number((((i - 32) / 16) * 98 + r1 * 3).toFixed(2)),
    size: Number((1.5 + r2 * 1.1).toFixed(2)),
    duration: Number((20 + r3 * 10).toFixed(2)),
    delay: Number((-r4 * 26).toFixed(2)),
    drift: Math.round(sign * (10 + r1 * 14)),
    opacity: Number((0.24 + r2 * 0.18).toFixed(2)),
    blur: 0,
  };
});

const CRYSTAL_FLAKES = [
  { left: 8, size: 13, duration: 22, delay: -4, drift: 28, opacity: 0.38 },
  { left: 28, size: 11, duration: 26, delay: -12, drift: -24, opacity: 0.32 },
  { left: 52, size: 13, duration: 24, delay: -8, drift: 24, opacity: 0.3 },
  { left: 74, size: 14, duration: 21, delay: -15, drift: -30, opacity: 0.36 },
  { left: 90, size: 12, duration: 25, delay: -2, drift: 22, opacity: 0.36 },
] as const;

const CrystalSnowflakeSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 2V22M2 12H22M4.93 4.93L19.07 19.07M19.07 4.93L4.93 19.07"
      stroke="#e0f2fe"
      strokeWidth="1.45"
      strokeLinecap="round"
    />
    <path
      d="M12 5L10 3M12 5L14 3M12 19L10 21M12 19L14 21M5 12L3 10M5 12L3 14M19 12L21 10M19 12L21 14"
      stroke="#bae6fd"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

export const WinterSnowOverlay: React.FC = React.memo(() => {
  const { appTheme, winterEffectsEnabled, winterSnowEnabled, winterSnowIntensity, santaFlybyNonce } =
    useAppTheme();
  const [showSanta, setShowSanta] = useState(false);

  const handleSantaComplete = useCallback(() => {
    setShowSanta(false);
  }, []);

  // Load the 3D Santa sleigh lazily only when explicitly triggered (keeps initial page load fast)

  // Play a single 3D Santa & sleigh flyby with tumbling gift drops ONLY when explicitly triggered
  useEffect(() => {
    if (!winterEffectsEnabled || santaFlybyNonce <= 0) {
      setShowSanta(false);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setShowSanta(false);
      return;
    }

    // Brief stagger so unlock/theme reveal settles cleanly; SantaSleigh3D calls onComplete when done
    setShowSanta(false);
    const startTimer = window.setTimeout(() => {
      setShowSanta(true);
    }, 220);
    const cleanupTimer = window.setTimeout(() => {
      setShowSanta(false);
    }, 150000);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(cleanupTimer);
    };
  }, [winterEffectsEnabled, santaFlybyNonce]);

  if (!winterEffectsEnabled) {
    return null;
  }

  const ratio = Math.max(0, Math.min(1, winterSnowIntensity / 100));
  const bgFlakeCount = Math.round(SNOWFLAKES.length * ratio);
  const crystalCount = Math.round(CRYSTAL_FLAKES.length * ratio);
  const fgFlakeCount = Math.round(12 * ratio);
  const showSnow = winterSnowEnabled && bgFlakeCount > 0;

  return (
    <>
      {showSnow && (
        <>
          <div
            aria-hidden="true"
            data-winter-snow="active"
            data-snow-count={bgFlakeCount}
            className="winter-snow-overlay fixed inset-0 pointer-events-none z-[5] overflow-hidden select-none"
          >
            {/* Subtle seasonal top glow wash tailored to Winter Frost vs Obsidian Amber */}
            <div
              className="winter-aurora-band absolute inset-x-0 top-0 h-[44vh] pointer-events-none"
              style={
                appTheme === 'winter'
                  ? undefined
                  : {
                      background:
                        'radial-gradient(ellipse 52% 85% at 18% 0%, rgba(255, 144, 0, 0.12) 0%, transparent 70%), radial-gradient(ellipse 46% 78% at 78% 0%, rgba(251, 191, 36, 0.08) 0%, transparent 68%)',
                    }
              }
            />

            {/* Lush 3-layer GPU-composited snowfall particles scaled by user intensity */}
            {SNOWFLAKES.slice(0, bgFlakeCount).map((flake, idx) => (
              <span
                key={idx}
                className="winter-snowflake"
                style={
                  {
                    left: `${flake.left}%`,
                    width: `${flake.size}px`,
                    height: `${flake.size}px`,
                    opacity: flake.opacity,
                    animationDuration: `${flake.duration}s`,
                    animationDelay: `${flake.delay}s`,
                    '--snow-drift': `${flake.drift}px`,
                  } as React.CSSProperties
                }
              />
            ))}

            {/* Delicate spinning 6-point crystal snowflakes */}
            {CRYSTAL_FLAKES.slice(0, crystalCount).map((crystal, idx) => (
              <span
                key={`crystal-${idx}`}
                className="winter-crystal-flake"
                style={
                  {
                    left: `${crystal.left}%`,
                    opacity: crystal.opacity,
                    animationDuration: `${crystal.duration}s`,
                    animationDelay: `${crystal.delay}s`,
                    '--snow-drift': `${crystal.drift}px`,
                  } as React.CSSProperties
                }
              >
                <CrystalSnowflakeSvg size={crystal.size} />
              </span>
            ))}
          </div>

          {/* Gentle light foreground snow drifting smoothly over headers/cards (especially visible on small screens) */}
          <div
            aria-hidden="true"
            data-snow-fg-count={fgFlakeCount}
            className="winter-snow-foreground fixed inset-0 pointer-events-none z-[38] overflow-hidden select-none"
          >
            {SNOWFLAKES.slice(0, fgFlakeCount).map((flake, idx) => (
              <span
                key={`fg-${idx}`}
                className="winter-snowflake"
                style={
                  {
                    left: `${(flake.left + idx * 4.7) % 98}%`,
                    width: `${Math.max(2, flake.size - 1.2).toFixed(2)}px`,
                    height: `${Math.max(2, flake.size - 1.2).toFixed(2)}px`,
                    opacity: Number(Math.min(0.68, flake.opacity * 0.72).toFixed(2)),
                    animationDuration: `${(flake.duration * 1.15).toFixed(2)}s`,
                    animationDelay: `${(flake.delay - 3.5).toFixed(2)}s`,
                    '--snow-drift': `${flake.drift}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </>
      )}

      {/* Real 3D Three.js Santa sleigh & reindeer diagonal sky flyby + tumbling 3D gift drops */}
      {showSanta && (
        <Suspense fallback={null}>
          <SantaSleigh3D runKey={santaFlybyNonce} onComplete={handleSantaComplete} />
        </Suspense>
      )}
    </>
  );
});
