import React, { useId, useState } from 'react';
import linkHubLogo256 from '../assets/LinkHub_logo_256.png';
import linkHubLogoAsset from '../assets/LinkHub_80946acb.png';
import winterLogoImg from '../assets/images/linkhub_winter_santa_logo_1798008265860.jpg';
import { useAppTheme } from './AppThemeProvider.tsx';

export { winterLogoImg as LINKHUB_WINTER_LOGO };

interface LinkHubLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  withTagline?: boolean;
  /** Optional override for theme previews in Settings -> Themes */
  forceTheme?: 'default' | 'winter';
  /** Optional override for showing the 3D Santa hat in theme previews */
  forceEffects?: boolean;
}

const MiniSantaHatSvg: React.FC<{ width: number; className?: string }> = ({
  width,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const velvetId = `sh-velvet-${uid}`;
  const foldShadowId = `sh-fold-${uid}`;
  const highlightId = `sh-hi-${uid}`;
  const brimId = `sh-brim-${uid}`;
  const pomId = `sh-pom-${uid}`;
  const tipShadeId = `sh-tip-${uid}`;

  return (
    <svg
      aria-hidden="true"
      width={width}
      height={Math.round(width * 0.8)}
      viewBox="0 0 64 51"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none drop-shadow-[0_4px_6px_rgba(2,6,18,0.75)] ${className}`}
    >
      <defs>
        {/* Main curved velvet crown gradient */}
        <linearGradient id={velvetId} x1="12" y1="6" x2="42" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff4d4f" />
          <stop offset="28%" stopColor="#e11d24" />
          <stop offset="68%" stopColor="#b0121a" />
          <stop offset="100%" stopColor="#69080e" />
        </linearGradient>

        {/* Deep crease shadow along the drooping fold */}
        <linearGradient id={foldShadowId} x1="28" y1="15" x2="54" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5a050a" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#9d0f17" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
        </linearGradient>

        {/* Overhead icy moonlight sheen sweeping across plush velvet */}
        <radialGradient id={highlightId} cx="34%" cy="22%" r="52%">
          <stop offset="0%" stopColor="#ffd1d1" stopOpacity="0.88" />
          <stop offset="42%" stopColor="#ff6b6b" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#ff4d4f" stopOpacity="0" />
        </radialGradient>

        {/* Curved tail cone shading */}
        <linearGradient id={tipShadeId} x1="38" y1="10" x2="56" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f43f46" />
          <stop offset="50%" stopColor="#c4121b" />
          <stop offset="100%" stopColor="#5e070c" />
        </linearGradient>

        {/* Plush fluffy fur brim 3D vertical shading */}
        <linearGradient id={brimId} x1="0" y1="30" x2="0" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="42%" stopColor="#f1f5f9" />
          <stop offset="78%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#8da0b8" />
        </linearGradient>

        {/* 3D spherical pom-pom shading */}
        <radialGradient id={pomId} cx="36%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#f1f5f9" />
          <stop offset="82%" stopColor="#bccbd9" />
          <stop offset="100%" stopColor="#7f93ac" />
        </radialGradient>
      </defs>

      {/* Soft contact shadow resting onto the logo badge underneath */}
      <ellipse cx="24" cy="44.8" rx="19.5" ry="3.6" fill="rgba(2,8,20,0.52)" />

      {/* Back drooping tail cone entering pom-pom */}
      <path
        d="M32 10.5 C 43 9.5, 53 16, 56 26.5 C 52 29, 46.5 29.5, 43.5 26 C 41.5 21, 37.5 18.5, 31 17 Z"
        fill={`url(#${tipShadeId})`}
      />

      {/* Main plush crimson velvet hat body */}
      <path
        d="M8.5 34.5 C 9.5 17.5, 19.5 4.8, 34 6.2 C 42.5 7, 48.8 14, 52.5 23.5 C 46.2 21.8, 41 21, 36.2 23.8 C 31.5 26.5, 29.2 31.2, 27.5 35 Z"
        fill={`url(#${velvetId})`}
      />

      {/* Deep cloth fold occlusion crease */}
      <path
        d="M27.5 35 C 29.2 31.2, 31.5 26.5, 36.2 23.8 C 41 21, 46.2 21.8, 52.5 23.5 C 48.5 16.5, 41.5 13.5, 34 15.8 C 28 17.6, 23 24.5, 19 34.5 Z"
        fill={`url(#${foldShadowId})`}
      />

      {/* Secondary sculpted cloth ripple fold on front left */}
      <path
        d="M12.5 33 C 14.8 22, 21.5 15, 30.5 14"
        stroke="rgba(88, 6, 12, 0.42)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M17.5 32.5 C 19.2 25, 24.5 20.5, 32 19.5"
        stroke="rgba(255, 170, 170, 0.28)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Plush overhead velvet specular sheen */}
      <path
        d="M10.8 32.5 C 11.8 17.8, 21 7.4, 34.2 8.2 C 39.2 8.5, 43.2 10.6, 46.5 14.5 C 39.5 10.8, 29.5 11.5, 21.5 19.2 C 16.8 23.6, 14 28, 12.6 33 Z"
        fill={`url(#${highlightId})`}
      />

      {/* Ambient occlusion seam where velvet enters white fur brim */}
      <path
        d="M6.5 33.8 C 14 31.2, 31 30.8, 39.8 33.2 L 38.5 36.2 C 29.5 34.2, 14.5 34.5, 7 36.8 Z"
        fill="rgba(75, 8, 14, 0.55)"
      />

      {/* Drooping 3D fuzzy white pom-pom */}
      <g>
        {/* Outer subtle puff silhouette */}
        <circle cx="53.6" cy="28.6" r="7.4" fill={`url(#${pomId})`} />
        <circle cx="49.2" cy="27.2" r="3.4" fill="#e2e8f0" />
        <circle cx="57.6" cy="26.8" r="3.1" fill="#e2e8f0" />
        <circle cx="55.8" cy="33.4" r="3.2" fill="#cbd5e1" />
        <circle cx="50.4" cy="33.2" r="2.8" fill="#cbd5e1" />
        {/* Crisp spherical core */}
        <circle cx="53.4" cy="28.2" r="6.8" fill={`url(#${pomId})`} />
        {/* Specular icy highlight */}
        <ellipse cx="51" cy="25.2" rx="2.7" ry="1.8" transform="rotate(-24 51 25.2)" fill="#ffffff" opacity="0.95" />
      </g>

      {/* Multi-layered plush fluffy white fur brim */}
      <g>
        {/* Main sculpted pill brim base */}
        <path
          d="M5.5 33.8 C 14 30.6, 31.5 30.5, 40.5 33.5 C 43.2 34.4, 44.2 37.8, 42.5 40.6 C 40.8 43.4, 37.2 44.5, 33.5 44 C 26 42.8, 17 42.8, 9.8 44.2 C 5.8 45, 2.5 42.8, 2.5 39.2 C 2.5 36.6, 3.6 34.6, 5.5 33.8 Z"
          fill={`url(#${brimId})`}
        />
        {/* Fluffy sculpted fur tufts along top & bottom edges */}
        <circle cx="7.2" cy="36.2" r="4.1" fill="#ffffff" opacity="0.92" />
        <circle cx="13.5" cy="34.2" r="4.5" fill="#ffffff" opacity="0.95" />
        <circle cx="20.8" cy="33.2" r="4.8" fill="#ffffff" opacity="0.96" />
        <circle cx="28.4" cy="33.4" r="4.6" fill="#f8fafc" opacity="0.95" />
        <circle cx="35.6" cy="34.8" r="4.2" fill="#f1f5f9" opacity="0.92" />
        <circle cx="39.8" cy="37.4" r="3.6" fill="#e2e8f0" opacity="0.92" />

        {/* Soft bottom fur puffs shaded with cool arctic shadow */}
        <circle cx="8.2" cy="41.2" r="3.2" fill="#b8c7d9" opacity="0.55" />
        <circle cx="16.2" cy="40.6" r="3.6" fill="#cbd5e1" opacity="0.55" />
        <circle cx="24.8" cy="40.4" r="3.5" fill="#cbd5e1" opacity="0.5" />
        <circle cx="33.4" cy="41.0" r="3.4" fill="#9fb2c7" opacity="0.55" />

        {/* Inner brim bright plush top ridge */}
        <path
          d="M7.5 35.8 C 16 32.8, 29.5 32.8, 37.8 35.6"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.9"
        />
        {/* Subtle bottom fleece contour */}
        <path
          d="M6.8 41.8 C 15.5 40, 29 40, 38.2 42"
          stroke="#7b8fa8"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.45"
        />
      </g>
    </svg>
  );
};

export const LinkHubLogo: React.FC<LinkHubLogoProps> = ({
  size = 'md',
  className = '',
  withTagline = false,
  forceTheme,
  forceEffects,
}) => {
  const { appTheme, winterEffectsEnabled } = useAppTheme();
  const isWinter = (forceTheme ?? appTheme) === 'winter';
  const showSantaHat = forceEffects ?? (forceTheme ? forceTheme === 'winter' : winterEffectsEnabled);

  const sizeConfig = {
    sm: {
      fontSize: 'text-[19px]',
      badgePad: 'px-[5px] py-[1.5px] rounded-[4px] ml-[2px]',
      tag: 'text-[9px]',
      hatWidth: 32,
      hatPos: '-top-[15px] -right-[12px] rotate-[14deg]',
    },
    md: {
      fontSize: 'text-[22px] sm:text-[25px]',
      badgePad: 'px-[6px] py-[2px] rounded-[5px] ml-[2.5px]',
      tag: 'text-[10px]',
      hatWidth: 42,
      hatPos: '-top-[17px] -right-[16px] rotate-[14deg]',
    },
    lg: {
      fontSize: 'text-[30px] sm:text-[34px]',
      badgePad: 'px-[8px] py-[2.5px] rounded-[6px] ml-[3px]',
      tag: 'text-xs',
      hatWidth: 52,
      hatPos: '-top-[24px] -right-[20px] rotate-[14deg]',
    },
    xl: {
      fontSize: 'text-[38px] sm:text-[46px]',
      badgePad: 'px-[10px] py-[3px] rounded-[7px] ml-[4px]',
      tag: 'text-sm',
      hatWidth: 64,
      hatPos: '-top-[30px] -right-[25px] rotate-[14deg]',
    },
  }[size];

  return (
    <div className={`inline-flex flex-col select-none ${className}`}>
      <div
        className={`font-title relative inline-flex items-center font-bold tracking-[-0.02em] leading-none ${sizeConfig.fontSize}`}
      >
        <span
          className={`font-bold leading-none transition-colors duration-300 ${
            isWinter
              ? 'text-[#f0f9ff] drop-shadow-[0_0_12px_rgba(125,211,252,0.22)]'
              : 'text-zinc-950 dark:text-white'
          }`}
        >
          Link
        </span>
        <span
          className={`relative font-bold leading-none inline-flex items-center justify-center transition-all duration-300 ${sizeConfig.badgePad} ${
            isWinter
              ? 'bg-gradient-to-br from-[#7dd3fc] via-[#38bdf8] to-[#0ea5e9] text-[#04101f] shadow-[0_0_16px_rgba(56,189,248,0.38)] ring-1 ring-white/30'
              : forceTheme === 'default'
                ? ''
                : 'bg-[#ff9000] text-black'
          }`}
          style={
            !isWinter && forceTheme === 'default'
              ? { backgroundColor: '#ff9000', color: '#000000' }
              : undefined
          }
        >
          hub
          {showSantaHat && (
            <MiniSantaHatSvg
              width={sizeConfig.hatWidth}
              className={`absolute ${sizeConfig.hatPos}`}
            />
          )}
        </span>
      </div>
      {withTagline && (
        <span
          className={`${sizeConfig.tag} font-semibold tracking-wider uppercase mt-1 transition-colors duration-300 ${
            isWinter ? 'text-[#7dd3fc]/80' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          {isWinter ? 'Winter Vault' : 'Private Vault'}
        </span>
      )}
    </div>
  );
};

export const LinkHubMark: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { appTheme } = useAppTheme();
  const isWinter = appTheme === 'winter';

  return (
    <span
      aria-hidden="true"
      className={`w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors ${
        isWinter
          ? 'bg-gradient-to-br from-[#7dd3fc] via-[#38bdf8] to-[#0ea5e9] text-[#04101f] shadow-[0_0_16px_rgba(56,189,248,0.35)]'
          : 'bg-[#ff9000] text-[#09090b]'
      } ${className}`}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M10.25 13.75L13.75 10.25"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M12.6 15.6L10.8 17.4C9.42 18.78 7.18 18.78 5.8 17.4C4.42 16.02 4.42 13.78 5.8 12.4L7.6 10.6"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11.4 8.4L13.2 6.6C14.58 5.22 16.82 5.22 18.2 6.6C19.58 7.98 19.58 10.22 18.2 11.6L16.4 13.4"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="17.5" cy="17.5" r="2" fill="currentColor" />
      </svg>
    </span>
  );
};

export interface LinkHubCompactLogoProps {
  className?: string;
  alt?: string;
  /** Optional override for theme previews in Settings -> Themes */
  forceTheme?: 'default' | 'winter';
}

// Fallback sources: bundled optimized asset -> bundled original asset -> GitHub raw links -> relative public links
export const LINKHUB_LOGO_CANDIDATES: string[] = [
  linkHubLogo256,
  linkHubLogoAsset,
  'https://raw.githubusercontent.com/debapriyo007/linkhub/main/src/assets/LinkHub_80946acb.png',
  'https://raw.githubusercontent.com/debapriyo007/linkhub/main/public/assets/LinkHub_80946acb.png',
  '/assets/LinkHub_80946acb.png',
  '/LinkHub_80946acb.png',
  '/assets/aistudio/LinkHub_80946acb.png',
];

export const LinkHubCompactLogo: React.FC<LinkHubCompactLogoProps> = ({
  className = '',
  alt = 'LinkHub',
  forceTheme,
}) => {
  const { appTheme } = useAppTheme();
  const isWinter = (forceTheme ?? appTheme) === 'winter';

  const [sourceIdx, setSourceIdx] = useState(0);
  const [hasFailedAll, setHasFailedAll] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [winterLoaded, setWinterLoaded] = useState(false);

  if (isWinter) {
    return (
      <div
        data-logo-theme="winter"
        className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-[#06101f] select-none ${className}`}
      >
        <div
          aria-hidden="true"
          className={`absolute inset-0 flex items-center justify-center p-1 font-title font-bold transition-opacity duration-200 ${
            winterLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <span className="text-[17px] font-extrabold text-[#f0f9ff] leading-none tracking-tight pr-0.5">
            L
          </span>
          <span className="w-5 h-5 rounded-[4.5px] bg-gradient-to-br from-[#7dd3fc] to-[#0ea5e9] text-[#04101f] font-extrabold text-[13px] inline-flex items-center justify-center leading-none">
            h
          </span>
        </div>
        <img
          src={winterLogoImg}
          alt={`${alt} Winter Christmas Edition`}
          draggable={false}
          onLoad={() => setWinterLoaded(true)}
          className={`w-full h-full object-cover object-center scale-[1.34] select-none pointer-events-none transition-opacity duration-300 ${
            winterLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }

  const activeSrc = LINKHUB_LOGO_CANDIDATES[sourceIdx] || '';

  const handleImageError = () => {
    if (sourceIdx + 1 < LINKHUB_LOGO_CANDIDATES.length) {
      setSourceIdx((prev) => prev + 1);
    } else {
      setHasFailedAll(true);
    }
  };

  return (
    <div
      data-logo-theme="default"
      className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-[#141417] select-none ${className}`}
    >
      {/* 1. Instant Vector Fallback: Displays immediately while loading or if images fail */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-center p-1 font-title font-bold transition-opacity duration-200 ${
          isLoaded && !hasFailedAll ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <span className="text-[17px] font-extrabold text-white leading-none tracking-tight pr-0.5">
          L
        </span>
        <span className="w-5 h-5 rounded-[4.5px] bg-[#ff9000] text-black font-extrabold text-[13px] inline-flex items-center justify-center leading-none">
          h
        </span>
      </div>

      {/* 2. High-fidelity Uploaded Image with Auto-fallback */}
      {!hasFailedAll && (
        <img
          src={activeSrc}
          alt={alt}
          draggable={false}
          onLoad={() => setIsLoaded(true)}
          onError={handleImageError}
          className={`w-full h-full object-cover object-center scale-[1.48] select-none pointer-events-none transition-opacity duration-200 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};



