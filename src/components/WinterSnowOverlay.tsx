import React, { useEffect, useState } from 'react';
import { useAppTheme } from './AppThemeProvider.tsx';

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

interface GiftDropSpec {
  left: number;
  size: number;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  body: string;
  lid: string;
  ribbon: string;
}

// Gift boxes released sequentially along Santa's flight path across the sky
const GIFT_DROPS: readonly GiftDropSpec[] = [
  { left: 16, size: 32, delay: 1.5, duration: 3.4, drift: -20, spin: -18, body: '#dc2626', lid: '#ef4444', ribbon: '#facc15' },
  { left: 30, size: 28, delay: 2.3, duration: 3.2, drift: 24, spin: 16, body: '#059669', lid: '#10b981', ribbon: '#fde047' },
  { left: 45, size: 34, delay: 3.1, duration: 3.5, drift: -18, spin: -14, body: '#0284c7', lid: '#38bdf8', ribbon: '#f8fafc' },
  { left: 59, size: 29, delay: 3.85, duration: 3.3, drift: 22, spin: 20, body: '#9f1239', lid: '#e11d48', ribbon: '#fef3c7' },
  { left: 72, size: 31, delay: 4.55, duration: 3.2, drift: -22, spin: -16, body: '#1d4ed8', lid: '#60a5fa', ribbon: '#fde047' },
  { left: 85, size: 27, delay: 5.2, duration: 3.0, drift: 16, spin: 14, body: '#d97706', lid: '#fbbf24', ribbon: '#dc2626' },
] as const;

const GiftBoxSvg: React.FC<{ gift: GiftDropSpec }> = ({ gift }) => (
  <svg
    width={gift.size}
    height={gift.size}
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="drop-shadow-[0_6px_14px_rgba(2,8,20,0.65)]"
  >
    {/* Bow loops */}
    <path
      d="M18 11 C 14 5, 9 6, 10.5 10 C 11.2 11.8, 15 12, 18 11 Z"
      fill={gift.ribbon}
    />
    <path
      d="M18 11 C 22 5, 27 6, 25.5 10 C 24.8 11.8, 21 12, 18 11 Z"
      fill={gift.ribbon}
    />
    {/* Gift box body */}
    <rect x="6" y="16" width="24" height="16" rx="2.5" fill={gift.body} />
    {/* Subtle body shading */}
    <rect x="6" y="16" width="24" height="3" fill="rgba(0,0,0,0.18)" />
    {/* Gift lid */}
    <rect x="4" y="11" width="28" height="6" rx="2" fill={gift.lid} />
    {/* Vertical ribbon */}
    <rect x="16" y="11" width="4" height="21" fill={gift.ribbon} />
    {/* Horizontal ribbon */}
    <rect x="6" y="22.2" width="24" height="3.2" fill={gift.ribbon} opacity="0.92" />
    {/* Bow center knot */}
    <circle cx="18" cy="11" r="2.2" fill={gift.ribbon} />
    {/* Soft top highlight */}
    <path d="M7 13.5 H14" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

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

const SantaSleighGraphic: React.FC = () => (
  <div className="relative flex items-center select-none">
    {/* Shimmering frosted stardust trail behind the sleigh */}
    <div
      aria-hidden="true"
      className="relative w-32 sm:w-44 h-10 mr-[-10px] overflow-visible pointer-events-none"
    >
      <div className="absolute right-0 top-[56%] w-full h-[2px] bg-gradient-to-l from-[#fde68a]/60 via-[#7dd3fc]/38 to-transparent blur-[1px]" />
      <span className="winter-santa-sparkle absolute right-3 top-2 w-1.5 h-1.5 rounded-full bg-[#fef08a] shadow-[0_0_8px_#fde047]" />
      <span
        className="winter-santa-sparkle absolute right-10 top-6 w-1 h-1 rounded-full bg-[#e0f2fe] shadow-[0_0_6px_#7dd3fc]"
        style={{ animationDelay: '0.18s' }}
      />
      <span
        className="winter-santa-sparkle absolute right-20 top-3 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_7px_#bae6fd]"
        style={{ animationDelay: '0.32s' }}
      />
      <span
        className="winter-santa-sparkle absolute right-28 top-6 w-1 h-1 rounded-full bg-[#fde68a]/85"
        style={{ animationDelay: '0.46s' }}
      />
    </div>

    {/* Crisp minimalist sleigh + Santa + two prancing reindeer silhouette */}
    <svg
      width="230"
      height="74"
      viewBox="0 0 260 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[185px] sm:w-[235px] h-auto drop-shadow-[0_0_16px_rgba(125,211,252,0.48)]"
      aria-hidden="true"
    >
      {/* Glowing reins linking sleigh to both reindeer */}
      <path
        d="M68 42 C 98 48, 126 42, 148 36 C 170 32, 190 30, 212 28"
        stroke="url(#santaReinsGrad)"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M68 45 C 102 52, 130 48, 152 40"
        stroke="#bae6fd"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Sleigh runners */}
      <path
        d="M12 67 C 16 74, 62 74, 72 67 C 78 63, 80 56, 75 53"
        stroke="#e0f2fe"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M24 62V70M58 62V70" stroke="#bae6fd" strokeWidth="2.1" strokeLinecap="round" />

      {/* Gift sack tucked in back of sleigh */}
      <path
        d="M18 46 C 14 38, 22 31, 31 35 C 35 37, 36 44, 34 50 Z"
        fill="#0c2340"
        stroke="#7dd3fc"
        strokeWidth="1.2"
      />
      <path d="M20 35 L 25 32 L 29 35" stroke="#fde68a" strokeWidth="1.2" strokeLinecap="round" />

      {/* Sleigh body */}
      <path
        d="M16 44 C 16 58, 22 64, 38 64 L 62 64 C 72 64, 76 54, 72 44 C 66 49, 58 51, 50 49 L 34 45 C 27 43, 21 41, 16 44 Z"
        fill="url(#santaSleighGrad)"
        stroke="#e0f2fe"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* Gold decorative trim stripe */}
      <path
        d="M20 51 C 32 56, 52 57, 70 50"
        stroke="#fde68a"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Santa torso */}
      <path
        d="M44 48 C 44 37, 50 30, 56 30 C 61 30, 65 37, 65 48 Z"
        fill="#dc2626"
        stroke="#fecaca"
        strokeWidth="0.9"
      />
      {/* White coat trim & belt */}
      <rect x="44" y="42" width="21" height="2.6" rx="1" fill="#0f172a" />
      <rect x="52.5" y="41.4" width="4" height="3.8" rx="0.8" fill="#fde047" />
      {/* Santa arm reaching to reins */}
      <path d="M58 37 L 68 42" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
      <circle cx="68.5" cy="42" r="2.2" fill="#f8fafc" />

      {/* Santa head & fluffy beard */}
      <circle cx="54.5" cy="25.5" r="5" fill="#fde6d2" />
      <path
        d="M50 26.5 C 50 32.5, 58 33.5, 60.5 27.5 C 58 29, 53 29, 50 26.5 Z"
        fill="#f8fafc"
      />

      {/* Santa's festive hat with white brim & drooping pom-pom */}
      <path
        d="M48.5 23 C 49.5 14, 57 12.5, 61 17 L 50 23.5 Z"
        fill="#ef4444"
      />
      <path
        d="M49.5 22.5 C 52 21, 56.5 20.5, 59.5 21.8"
        stroke="#ffffff"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="43.5" cy="18.2" r="2.1" fill="#ffffff" />
      <path d="M50 18.5 Q 46 15.5 43.8 18" stroke="#ef4444" strokeWidth="3.2" strokeLinecap="round" />

      {/* Rear Reindeer */}
      <g transform="translate(120, 12)">
        {/* Back & front legs */}
        <path
          d="M12 36 L 6 52 M18 37 L 15 54 M38 35 L 47 47 M42 33 L 52 40"
          stroke="#e0f2fe"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Body & neck */}
        <path
          d="M8 31 C 14 27, 29 27, 38 25 L 44 17 C 46 14, 49 14, 52 15.5 L 57 18 C 58 19, 57 21.5, 54 22 L 47 22 L 41 34 C 33 38, 17 39, 9 35 C 7 34, 7 32, 8 31 Z"
          fill="url(#reindeerGrad)"
        />
        {/* Tail */}
        <path d="M8 32 L 3 28" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" />
        {/* Antlers */}
        <path
          d="M47 15 L 44 7 M45 10 L 40 8 M45 10 L 47 5 M50 14.5 L 50 6 M50 9.5 L 55 7.5"
          stroke="#bae6fd"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>

      {/* Lead Reindeer (Rudolph with soft glowing red nose!) */}
      <g transform="translate(182, 4)">
        <path
          d="M12 36 L 5 51 M18 37 L 14 54 M39 34 L 49 45 M43 32 L 54 38"
          stroke="#f0f9ff"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M8 31 C 15 26, 30 26, 39 24 L 45 16 C 47 13, 50 13, 53 14.5 L 59 17.5 C 60 19, 59 21.5, 56 22 L 48 22 L 42 34 C 33 38, 17 39, 9 35 C 7 34, 7 32, 8 31 Z"
          fill="url(#reindeerGrad)"
        />
        <path d="M8 32 L 3 27.5" stroke="#f0f9ff" strokeWidth="2.3" strokeLinecap="round" />
        <path
          d="M48 14 L 45 5.5 M46 9 L 40.5 7 M46 9 L 48 4 M51 13.5 L 51 5 M51 8.5 L 56.5 6.5"
          stroke="#e0f2fe"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Glowing nose */}
        <circle cx="59.5" cy="18.6" r="4.5" fill="#ef4444" opacity="0.32" />
        <circle cx="59.2" cy="18.6" r="2.2" fill="#ff6b6b" />
      </g>

      <defs>
        <linearGradient id="santaReinsGrad" x1="68" y1="42" x2="212" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id="santaSleighGrad" x1="16" y1="44" x2="72" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#b91c1c" />
          <stop offset="55%" stopColor="#991b1b" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
        <linearGradient id="reindeerGrad" x1="8" y1="14" x2="58" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="55%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#f8fafc" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);

export const WinterSnowOverlay: React.FC = React.memo(() => {
  const { appTheme, winterSnowEnabled, winterSnowIntensity, santaFlybyNonce } = useAppTheme();
  const [showSanta, setShowSanta] = useState(false);

  // Play a single short Santa & sleigh flyby with gift drops ONLY when explicitly triggered (e.g., on unlock to home screen)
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

    // Brief stagger so unlock/theme reveal settles cleanly, then clean up after last gift lands
    setShowSanta(false);
    const startTimer = window.setTimeout(() => {
      setShowSanta(true);
    }, 280);
    const cleanupTimer = window.setTimeout(() => {
      setShowSanta(false);
    }, 9800);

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
                    filter: flake.blur > 0 ? `blur(${flake.blur}px)` : undefined,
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

      {/* One-time short Santa & sleigh with reindeer sky flyby + dropped gift boxes */}
      {showSanta && (
        <>
          <div
            key={`santa-${santaFlybyNonce}`}
            aria-hidden="true"
            data-santa-flyby="active"
            className="winter-santa-flyby fixed left-0 top-[7.5%] sm:top-[7%] z-[60] pointer-events-none will-change-transform"
          >
            <div className="winter-santa-bob">
              <SantaSleighGraphic />
            </div>
          </div>

          <div
            key={`gifts-${santaFlybyNonce}`}
            aria-hidden="true"
            data-santa-gifts="active"
            className="fixed inset-0 z-[59] pointer-events-none overflow-hidden select-none"
          >
            {GIFT_DROPS.map((gift, idx) => (
              <div
                key={idx}
                className="winter-gift-drop fixed top-[11%] sm:top-[10.5%] will-change-transform"
                style={
                  {
                    left: `${gift.left}%`,
                    animationDuration: `${gift.duration}s`,
                    animationDelay: `${gift.delay}s`,
                    '--gift-drift': `${gift.drift}px`,
                    '--gift-spin': `${gift.spin}deg`,
                  } as React.CSSProperties
                }
              >
                <div className="relative">
                  <GiftBoxSvg gift={gift} />
                  <span
                    className="winter-santa-sparkle absolute -top-1.5 -right-1 w-1.5 h-1.5 rounded-full bg-[#fef08a] shadow-[0_0_8px_#fde047]"
                    style={{ animationDelay: `${idx * 0.14}s` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
});
