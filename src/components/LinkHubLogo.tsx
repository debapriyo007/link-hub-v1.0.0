import React, { useState } from 'react';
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
}

const MiniSantaHatSvg: React.FC<{ width: number; className?: string }> = ({
  width,
  className = '',
}) => (
  <svg
    aria-hidden="true"
    width={width}
    height={Math.round(width * 0.78)}
    viewBox="0 0 36 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`pointer-events-none select-none drop-shadow-[0_2px_4px_rgba(2,8,20,0.65)] ${className}`}
  >
    {/* Deep crimson base fold shadow (no url(#id) so it works everywhere in DOM) */}
    <path
      d="M5 20 C 7 6, 19 2.5, 29.5 11.5 C 31.2 13, 31.8 15.2, 31 17.4 L 27.2 16.4 C 26.8 14, 24.4 13, 21.8 14.5 C 18.8 16.2, 17 18.2, 15.2 19.6 Z"
      fill="#dc2626"
    />
    {/* Rich darker crimson underside crease */}
    <path
      d="M15.2 19.6 C 17 18.2, 18.8 16.2, 21.8 14.5 C 24.4 13, 26.8 14, 27.2 16.4 L 31 17.4 C 30.8 16.2, 30.4 14.4, 28.5 13 C 23 11.2, 18.5 14.2, 14 19.6 Z"
      fill="#991b1b"
      opacity="0.72"
    />
    {/* Bright festive red top crown highlight */}
    <path
      d="M6.8 18.4 C 8.6 8.2, 18.4 4.8, 27.2 11.2 C 21 7.6, 13.6 9.8, 9.8 18.4 Z"
      fill="#ef4444"
    />
    {/* Crisp subtle sheen arc */}
    <path
      d="M9.5 16.5 C 11.8 8.2, 19.5 6.4, 25.4 10.6"
      stroke="rgba(255,255,255,0.45)"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    {/* Drooping pom-pom */}
    <circle cx="31.2" cy="18.2" r="3.6" fill="#f8fafc" />
    <circle cx="30.2" cy="17.2" r="1.2" fill="#ffffff" opacity="0.95" />
    {/* Fluffy white fur brim */}
    <rect x="2.2" y="18.2" width="21.2" height="6.2" rx="3.1" fill="#f8fafc" />
    <path
      d="M4.2 21.2 C 8.5 22.8, 16.5 22.8, 21.2 21.2"
      stroke="#cbd5e1"
      strokeWidth="1"
      strokeLinecap="round"
      opacity="0.65"
    />
  </svg>
);

export const LinkHubLogo: React.FC<LinkHubLogoProps> = ({
  size = 'md',
  className = '',
  withTagline = false,
  forceTheme,
}) => {
  const { appTheme } = useAppTheme();
  const isWinter = (forceTheme ?? appTheme) === 'winter';

  const sizeConfig = {
    sm: {
      fontSize: 'text-[19px]',
      badgePad: 'px-[5px] py-[1.5px] rounded-[4px] ml-[2px]',
      tag: 'text-[9px]',
      hatWidth: 28,
      hatPos: '-top-[13px] -right-[10px] rotate-[14deg]',
      sparkle: 9,
    },
    md: {
      fontSize: 'text-[22px] sm:text-[25px]',
      badgePad: 'px-[6px] py-[2px] rounded-[5px] ml-[2.5px]',
      tag: 'text-[10px]',
      hatWidth: 36,
      hatPos: '-top-[14px] -right-[13px] rotate-[14deg]',
      sparkle: 11,
    },
    lg: {
      fontSize: 'text-[30px] sm:text-[34px]',
      badgePad: 'px-[8px] py-[2.5px] rounded-[6px] ml-[3px]',
      tag: 'text-xs',
      hatWidth: 44,
      hatPos: '-top-[20px] -right-[16px] rotate-[14deg]',
      sparkle: 13,
    },
    xl: {
      fontSize: 'text-[38px] sm:text-[46px]',
      badgePad: 'px-[10px] py-[3px] rounded-[7px] ml-[4px]',
      tag: 'text-sm',
      hatWidth: 54,
      hatPos: '-top-[25px] -right-[20px] rotate-[14deg]',
      sparkle: 15,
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
          {isWinter && (
            <>
              <MiniSantaHatSvg
                width={sizeConfig.hatWidth}
                className={`absolute ${sizeConfig.hatPos}`}
              />
              <svg
                aria-hidden="true"
                width={sizeConfig.sparkle}
                height={sizeConfig.sparkle}
                viewBox="0 0 16 16"
                fill="none"
                className="pointer-events-none absolute -bottom-[3px] -left-[4px] text-[#e0f2fe] drop-shadow-[0_0_6px_rgba(186,230,253,0.9)]"
              >
                <path
                  d="M8 0.5L9.4 6.6L15.5 8L9.4 9.4L8 15.5L6.6 9.4L0.5 8L6.6 6.6L8 0.5Z"
                  fill="currentColor"
                />
              </svg>
            </>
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



