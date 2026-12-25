import React from 'react';
import { useAppTheme } from './AppThemeProvider.tsx';

export type FairyLightsVariant =
  | 'desktop'
  | 'mobile'
  | 'sidebar'
  | 'sidebar-compact'
  | 'lock';

interface NavbarFairyLightsProps {
  /** Override number of micro-bulbs strung along the cord */
  bulbCount?: number;
  /** Layout & density preset */
  variant?: FairyLightsVariant;
  className?: string;
}

// Exact classic 4-color holiday string sequence matching the reference video:
// Red -> Green -> Yellow -> Blue (alternating ON/OFF in pairs: Red+Green <-> Yellow+Blue)
const VIDEO_BULB_COLORS: ReadonlyArray<{
  name: string;
  group: 'a' | 'b';
  offBg: string;
  onBg: string;
  haloBg: string;
}> = [
  // Red (Group A)
  {
    name: 'red',
    group: 'a',
    offBg: 'linear-gradient(180deg, rgba(168,36,52,0.72) 0%, rgba(118,22,34,0.68) 100%)',
    onBg: 'radial-gradient(ellipse at 45% 42%, #fff5f6 0%, #ff6b81 36%, #ff2e4d 78%, #d91436 100%)',
    haloBg: 'radial-gradient(circle, rgba(255,66,94,0.78) 0%, rgba(255,46,77,0.34) 42%, rgba(255,46,77,0) 74%)',
  },
  // Green (Group A)
  {
    name: 'green',
    group: 'a',
    offBg: 'linear-gradient(180deg, rgba(24,132,78,0.72) 0%, rgba(14,88,52,0.68) 100%)',
    onBg: 'radial-gradient(ellipse at 45% 42%, #f0fff7 0%, #5eeea0 36%, #16d970 78%, #08a852 100%)',
    haloBg: 'radial-gradient(circle, rgba(46,232,128,0.76) 0%, rgba(22,217,112,0.32) 42%, rgba(22,217,112,0) 74%)',
  },
  // Yellow / Warm Gold (Group B)
  {
    name: 'yellow',
    group: 'b',
    offBg: 'linear-gradient(180deg, rgba(168,128,28,0.72) 0%, rgba(116,86,16,0.68) 100%)',
    onBg: 'radial-gradient(ellipse at 45% 42%, #fffff4 0%, #ffea66 36%, #ffcc1a 78%, #e09f00 100%)',
    haloBg: 'radial-gradient(circle, rgba(255,216,56,0.8) 0%, rgba(255,196,20,0.34) 42%, rgba(255,196,20,0) 74%)',
  },
  // Blue / Sky Cyan (Group B)
  {
    name: 'blue',
    group: 'b',
    offBg: 'linear-gradient(180deg, rgba(28,116,168,0.72) 0%, rgba(16,74,116,0.68) 100%)',
    onBg: 'radial-gradient(ellipse at 45% 42%, #f2fbff 0%, #7ad7ff 36%, #29b6f6 78%, #0284c7 100%)',
    haloBg: 'radial-gradient(circle, rgba(64,196,255,0.78) 0%, rgba(41,182,246,0.34) 42%, rgba(41,182,246,0) 74%)',
  },
];

// Deterministic natural sag along a smooth multi-swag catenary wire
function computeCatenarySag(
  t: number,
  swagCount: number,
  maxDipPx: number
): { sagY: number; slopeDeg: number } {
  const scaled = t * swagCount;
  const local = scaled - Math.floor(scaled); // 0..1 within one swag
  const sagY = 4 * maxDipPx * local * (1 - local);
  // Follow the curve naturally like real clipped string bulbs
  const slopeDeg = (0.5 - local) * 20;
  return { sagY, slopeDeg };
}

export const NavbarFairyLights: React.FC<NavbarFairyLightsProps> = React.memo(
  ({ bulbCount, variant = 'desktop', className = '' }) => {
    const { winterEffectsEnabled } = useAppTheme();

    if (!winterEffectsEnabled) {
      return null;
    }

    const isMobile = variant === 'mobile';
    const isSidebar = variant === 'sidebar';
    const isSidebarCompact = variant === 'sidebar-compact';
    const isLock = variant === 'lock';
    const isMini = isSidebar || isSidebarCompact;

    // Original lighter, balanced bulb count & spacing
    const count =
      bulbCount ??
      (isSidebarCompact ? 3 : isSidebar ? 6 : isMobile ? 9 : isLock ? 14 : 16);

    const swagCount = isSidebarCompact ? 1 : isSidebar ? 2 : isMobile ? 3 : isLock ? 4 : 5;
    const dipPx = isSidebarCompact ? 6 : isSidebar ? 7 : isMobile ? 8 : isLock ? 10 : 9;

    const bulbs = Array.from({ length: count }, (_, idx) => {
      const t = count === 1 ? 0.5 : 0.04 + (idx / (count - 1)) * 0.92;
      const { sagY, slopeDeg } = computeCatenarySag(t, swagCount, dipPx);
      const color = VIDEO_BULB_COLORS[idx % VIDEO_BULB_COLORS.length];
      // Subtle gentle wire-follower tilt + light organic twist
      const twistDeg = Number((slopeDeg * 0.7 + (((idx * 7) % 5) - 2) * 2.5).toFixed(1));

      return {
        idx,
        leftPct: Number((t * 100).toFixed(2)),
        sagY: Number(sagY.toFixed(1)),
        twistDeg,
        color,
      };
    });

    // Smooth continuous curved catenary SVG wire
    const segW = 1000 / swagCount;
    const wireSegments: string[] = ['M 0 1'];
    for (let s = 0; s < swagCount; s++) {
      const x0 = s * segW;
      const xm = x0 + segW / 2;
      const x1 = x0 + segW;
      const ctrlY = 1 + dipPx * 2;
      wireSegments.push(`Q ${xm.toFixed(1)} ${ctrlY.toFixed(1)} ${x1.toFixed(1)} 1`);
    }
    const wireD = wireSegments.join(' ');
    const svgHeight = Math.ceil(dipPx + 4);

    return (
      <div
        aria-hidden="true"
        data-fairy-lights={variant}
        className={`pointer-events-none select-none absolute inset-x-0 z-20 overflow-visible ${
          isLock
            ? 'top-0 h-[36px]'
            : isSidebarCompact
              ? '-bottom-[8px] h-[20px]'
              : isSidebar
                ? '-bottom-[8px] h-[22px]'
                : isMobile
                  ? '-bottom-[8px] h-[24px]'
                  : '-bottom-[8px] h-[26px]'
        } ${className}`}
      >
        {/* Smooth continuous dark matte holiday wire */}
        <svg
          className="absolute inset-x-0 top-0 w-full overflow-visible"
          style={{ height: `${svgHeight}px` }}
          viewBox={`0 0 1000 ${svgHeight}`}
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d={wireD}
            stroke="rgba(0, 0, 0, 0.45)"
            strokeWidth={isMini ? '1.8' : '2'}
            strokeLinecap="round"
            transform="translate(0, 1.2)"
          />
          <path
            d={wireD}
            stroke="#223029"
            strokeWidth={isMini ? '1.25' : '1.45'}
            strokeLinecap="round"
          />
        </svg>

        {/* Delicate original-sized micro-bulbs with the alternating Red+Green <-> Yellow+Blue animation */}
        {bulbs.map((bulb) => {
          const groupClass = bulb.color.group === 'a' ? 'fairy-pair-a' : 'fairy-pair-b';
          return (
            <span
              key={bulb.idx}
              className="absolute top-0 flex flex-col items-center origin-top"
              style={{
                left: `${bulb.leftPct}%`,
                transform: `translate(-50%, ${bulb.sagY}px) rotate(${bulb.twistDeg}deg)`,
              }}
            >
              {/* Slim dark insulated socket hugging the wire */}
              <span
                className={`block rounded-t-[1px] rounded-b-[1.5px] bg-[#1c2822] ${
                  isMini ? 'w-[3px] h-[3.2px]' : 'w-[3.5px] h-[3.8px]'
                }`}
              />
              {/* Delicate original teardrop glass bulb */}
              <span
                className={`relative block -mt-[0.5px] ${
                  isMini
                    ? 'w-[5px] h-[7px]'
                    : isMobile
                      ? 'w-[5.5px] h-[8px]'
                      : 'w-[6px] h-[9px]'
                }`}
              >
                {/* Resting tinted glass body (visible when bulb is OFF) */}
                <span
                  className="fairy-bulb-off"
                  style={{ background: bulb.color.offBg }}
                />

                {/* Soft glowing radial aura (animates purely via GPU opacity) */}
                <span
                  className={`fairy-pair-halo ${groupClass}`}
                  style={{ background: bulb.color.haloBg }}
                />

                {/* Bright illuminated glass bulb core */}
                <span
                  className={`fairy-pair-core ${groupClass}`}
                  style={{ background: bulb.color.onBg }}
                />

                {/* Crisp curved specular reflection highlight on the glass */}
                <span className="absolute top-[18%] left-[20%] w-[24%] h-[40%] rounded-full bg-white/75 pointer-events-none" />
              </span>
            </span>
          );
        })}
      </div>
    );
  }
);
