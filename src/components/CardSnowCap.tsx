import React, { useId } from 'react';
import { useAppTheme } from './AppThemeProvider.tsx';

interface CardSnowCapProps {
  /** Whether the snow/frost ledge is currently cascading off the card */
  isBroken: boolean;
  /** Incrementing key so repeat hover/clicks replay the cascade cleanly */
  breakKey: number;
  /** Visual radius/thickness preset to hug desktop grid cards, mobile cards, or slim list rows */
  variant?: 'card' | 'mobile' | 'list' | 'lock';
  /** Deterministic variation seed so adjacent cards have distinct organic snow-drip silhouettes */
  seed?: string;
}

// Seamless continuous scalloped snow blanket path (zero internal seams when intact)
const INTACT_SNOW_PATH =
  'M 0 22 Q 0 0 22 0 L 378 0 Q 400 0 400 22 L 400 27 C 394 31, 389 22, 381 18 C 373 14, 366 24, 356 19 C 346 14, 336 25, 325 20 C 314 15, 304 26, 293 20 C 282 14, 272 25, 261 20 C 250 15, 240 27, 229 21 C 218 15, 208 28, 196 22 C 184 16, 174 26, 162 20 C 150 14, 140 25, 128 20 C 116 15, 106 27, 94 21 C 82 15, 72 24, 60 19 C 48 14, 38 25, 26 20 C 14 15, 7 31, 0 27 Z';

// Varied organic snow clumps, tiny ice splinters, and powder flecks (no boxy vertical slices!)
interface SnowDropSpec {
  left: string;
  top: string;
  w: number;
  h: number;
  dx: number;
  dy: number;
  rot: number;
  delayMs: number;
  durMs: number;
  kind: 'puff' | 'shard' | 'dust';
}

const NATURAL_SNOW_CASCADE: ReadonlyArray<SnowDropSpec> = [
  { left: '4%', top: '6px', w: 13, h: 9, dx: -16, dy: 98, rot: -42, delayMs: 20, durMs: 760, kind: 'puff' },
  { left: '10%', top: '3px', w: 6, h: 7, dx: -8, dy: 122, rot: 54, delayMs: 90, durMs: 820, kind: 'shard' },
  { left: '16%', top: '9px', w: 15, h: 10, dx: -12, dy: 136, rot: 36, delayMs: 0, durMs: 880, kind: 'puff' },
  { left: '24%', top: '5px', w: 4.5, h: 4.5, dx: -20, dy: 112, rot: 0, delayMs: 60, durMs: 780, kind: 'dust' },
  { left: '29%', top: '10px', w: 7, h: 8.5, dx: 6, dy: 150, rot: -68, delayMs: 45, durMs: 900, kind: 'shard' },
  { left: '36%', top: '4px', w: 17, h: 10, dx: -10, dy: 142, rot: -28, delayMs: 115, durMs: 860, kind: 'puff' },
  { left: '44%', top: '8px', w: 5, h: 5, dx: 12, dy: 128, rot: 0, delayMs: 30, durMs: 740, kind: 'dust' },
  { left: '50%', top: '11px', w: 12, h: 8, dx: 8, dy: 162, rot: 48, delayMs: 15, durMs: 920, kind: 'puff' },
  { left: '57%', top: '4px', w: 6.5, h: 8, dx: -6, dy: 138, rot: 72, delayMs: 140, durMs: 810, kind: 'shard' },
  { left: '63%', top: '9px', w: 16, h: 9.5, dx: 18, dy: 148, rot: -38, delayMs: 55, durMs: 880, kind: 'puff' },
  { left: '71%', top: '3px', w: 4.5, h: 4.5, dx: 22, dy: 108, rot: 0, delayMs: 100, durMs: 740, kind: 'dust' },
  { left: '76%', top: '10px', w: 7, h: 8.5, dx: 14, dy: 142, rot: 58, delayMs: 75, durMs: 860, kind: 'shard' },
  { left: '84%', top: '5px', w: 14, h: 9, dx: 20, dy: 126, rot: 34, delayMs: 125, durMs: 800, kind: 'puff' },
  { left: '92%', top: '7px', w: 5.5, h: 5.5, dx: 24, dy: 102, rot: 0, delayMs: 40, durMs: 760, kind: 'dust' },
];

export const CardSnowCap: React.FC<CardSnowCapProps> = React.memo(
  ({ isBroken, breakKey, variant = 'card', seed = '' }) => {
    const { winterEffectsEnabled } = useAppTheme();
    const uid = useId().replace(/:/g, '');

    if (!winterEffectsEnabled) {
      return null;
    }

    const flipped = seed.length > 0 && seed.charCodeAt(seed.length - 1) % 2 === 1;
    const isList = variant === 'list';
    const isMobile = variant === 'mobile';
    const isLock = variant === 'lock';
    const topGradId = `sc-top-${uid}`;
    const rimGradId = `sc-rim-${uid}`;
    const icicleGradId = `sc-ice-${uid}`;

    return (
      <div
        key={isBroken ? `broken-${breakKey}` : 'intact'}
        aria-hidden="true"
        data-card-snow-cap={variant}
        data-ice-broken={isBroken ? 'true' : 'false'}
        className={`pointer-events-none select-none absolute inset-x-[-1px] -top-[2px] z-25 overflow-visible ${
          isList ? 'h-[14px]' : isLock ? 'h-[22px]' : isMobile ? 'h-[22px]' : 'h-[23px]'
        } ${!isBroken && breakKey > 0 ? 'ice-cap-reform' : ''}`}
      >
        {/* Seamless snow blanket — static with zero animation overhead when intact; peels off organically when broken */}
        <svg
          viewBox="0 0 400 34"
          preserveAspectRatio="none"
          className={`w-full h-full overflow-visible ${
            flipped ? 'scale-x-[-1]' : ''
          } ${isBroken ? 'snow-ledge-peel' : ''}`}
        >
          <defs>
            <linearGradient id={topGradId} x1="0" y1="0" x2="0" y2="29" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="56%" stopColor="#f5fbff" />
              <stop offset="82%" stopColor="#dbeafe" />
              <stop offset="100%" stopColor="#93c5fd" />
            </linearGradient>

            <linearGradient id={rimGradId} x1="0" y1="0" x2="0" y2="11" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
            </linearGradient>

            <linearGradient id={icicleGradId} x1="0" y1="12" x2="0" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.92" />
              <stop offset="68%" stopColor="#7dd3fc" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          <path
            d={INTACT_SNOW_PATH}
            fill="rgba(2, 12, 28, 0.36)"
            transform="translate(0, 3.2)"
          />
          <path
            d={INTACT_SNOW_PATH}
            fill={`url(#${icicleGradId})`}
            transform="translate(0, 2)"
          />
          <path d={INTACT_SNOW_PATH} fill={`url(#${topGradId})`} />
          <path
            d={INTACT_SNOW_PATH}
            fill={`url(#${rimGradId})`}
            transform="scale(1, 0.56)"
          />
        </svg>

        {/* Organic cascading snow puffs, tiny ice splinters & drifting powder mounted only on break */}
        {isBroken &&
          NATURAL_SNOW_CASCADE.map((drop, idx) => (
            <span
              key={idx}
              className={
                drop.kind === 'puff'
                  ? 'snow-cascade-puff'
                  : drop.kind === 'shard'
                    ? 'snow-cascade-shard'
                    : 'snow-cascade-dust'
              }
              style={
                {
                  left: drop.left,
                  top: isList ? '2px' : drop.top,
                  width: `${drop.w}px`,
                  height: `${drop.h}px`,
                  animationDuration: `${drop.durMs}ms`,
                  animationDelay: `${drop.delayMs}ms`,
                  '--drop-dx': `${flipped ? -drop.dx : drop.dx}px`,
                  '--drop-dy': `${drop.dy}px`,
                  '--drop-rot': `${flipped ? -drop.rot : drop.rot}deg`,
                } as React.CSSProperties
              }
            />
          ))}
      </div>
    );
  }
);
