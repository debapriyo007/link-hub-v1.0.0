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

const SNOWFLAKES: readonly SnowflakeSpec[] = Array.from({ length: 96 }, (_, i) => {
  const layer = i < 24 ? 'fg' : i < 66 ? 'mid' : 'bg';
  const r1 = seeded(i, 1);
  const r2 = seeded(i, 2);
  const r3 = seeded(i, 3);
  const r4 = seeded(i, 4);
  const sign = i % 2 === 0 ? 1 : -1;

  if (layer === 'fg') {
    return {
      left: Number(((i / 24) * 96 + r1 * 4).toFixed(2)),
      size: Number((4.0 + r2 * 2.2).toFixed(2)),
      duration: Number((9.5 + r3 * 4.5).toFixed(2)),
      delay: Number((-r4 * 14).toFixed(2)),
      drift: Math.round(sign * (24 + r1 * 24)),
      opacity: Number((0.68 + r2 * 0.24).toFixed(2)),
      blur: r3 > 0.65 ? 0.35 : 0,
    };
  }
  if (layer === 'mid') {
    return {
      left: Number((((i - 24) / 42) * 98 + r1 * 2.5).toFixed(2)),
      size: Number((2.4 + r2 * 1.6).toFixed(2)),
      duration: Number((13.5 + r3 * 6.5).toFixed(2)),
      delay: Number((-r4 * 20).toFixed(2)),
      drift: Math.round(sign * (16 + r1 * 20)),
      opacity: Number((0.44 + r2 * 0.28).toFixed(2)),
      blur: r3 > 0.72 ? 0.3 : 0,
    };
  }
  return {
    left: Number((((i - 66) / 30) * 98 + r1 * 3).toFixed(2)),
    size: Number((1.5 + r2 * 1.3).toFixed(2)),
    duration: Number((20 + r3 * 11).toFixed(2)),
    delay: Number((-r4 * 28).toFixed(2)),
    drift: Math.round(sign * (12 + r1 * 16)),
    opacity: Number((0.24 + r2 * 0.2).toFixed(2)),
    blur: 0.75,
  };
});

const CRYSTAL_FLAKES = [
  { left: 6, size: 14, duration: 22, delay: -4, drift: 32, opacity: 0.42 },
  { left: 24, size: 11, duration: 26, delay: -12, drift: -28, opacity: 0.34 },
  { left: 48, size: 13, duration: 24, delay: -8, drift: 26, opacity: 0.3 },
  { left: 72, size: 15, duration: 21, delay: -15, drift: -34, opacity: 0.38 },
  { left: 89, size: 12, duration: 25, delay: -2, drift: 24, opacity: 0.4 },
  { left: 36, size: 12, duration: 23, delay: -10, drift: 22, opacity: 0.34 },
  { left: 61, size: 14, duration: 27, delay: -18, drift: -26, opacity: 0.36 },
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
  const { appTheme, winterSnowEnabled, winterSnowIntensity, santaFlybyNonce } = useAppTheme();
  const [showSanta, setShowSanta] = useState(false);

  const handleSantaComplete = useCallback(() => {
    setShowSanta(false);
  }, []);

  // Load the 3D Santa sleigh lazily only when explicitly triggered (keeps initial page load fast)

  // Play a single 3D Santa & sleigh flyby with tumbling gift drops ONLY when explicitly triggered
  useEffect(() => {
    if (appTheme !== 'winter' || santaFlybyNonce <= 0) {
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
  }, [appTheme, santaFlybyNonce]);

  if (appTheme !== 'winter') {
    return null;
  }

  const ratio = Math.max(0, Math.min(1, winterSnowIntensity / 100));
  const bgFlakeCount = Math.round(SNOWFLAKES.length * ratio);
  const crystalCount = Math.round(CRYSTAL_FLAKES.length * ratio);
  const fgFlakeCount = Math.round(28 * ratio);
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
            {/* Subtle arctic frost aurora wash at top corners */}
            <div className="winter-aurora-band absolute inset-x-0 top-0 h-[44vh] pointer-events-none" />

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
