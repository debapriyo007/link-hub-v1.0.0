import React from 'react';

interface LinkHubLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  withTagline?: boolean;
}

export const LinkHubLogo: React.FC<LinkHubLogoProps> = ({
  size = 'md',
  className = '',
  withTagline = false,
}) => {
  const sizeConfig = {
    sm: {
      fontSize: 'text-[19px]',
      badgePad: 'px-[5px] py-[1.5px] rounded-[4px] ml-[2px]',
      tag: 'text-[9px]',
    },
    md: {
      fontSize: 'text-[22px] sm:text-[25px]',
      badgePad: 'px-[6px] py-[2px] rounded-[5px] ml-[2.5px]',
      tag: 'text-[10px]',
    },
    lg: {
      fontSize: 'text-[30px] sm:text-[34px]',
      badgePad: 'px-[8px] py-[2.5px] rounded-[6px] ml-[3px]',
      tag: 'text-xs',
    },
    xl: {
      fontSize: 'text-[38px] sm:text-[46px]',
      badgePad: 'px-[10px] py-[3px] rounded-[7px] ml-[4px]',
      tag: 'text-sm',
    },
  }[size];

  return (
    <div className={`inline-flex flex-col select-none ${className}`}>
      <div
        className={`inline-flex items-center font-extrabold tracking-[-0.03em] leading-none ${sizeConfig.fontSize}`}
        style={{
          fontFamily: '"Helvetica Neue", Arial, "Outfit", sans-serif',
        }}
      >
        <span className="text-white font-extrabold leading-none">Link</span>
        <span
          className={`bg-[#ff9000] text-black font-extrabold leading-none inline-flex items-center justify-center ${sizeConfig.badgePad}`}
        >
          hub
        </span>
      </div>
      {withTagline && (
        <span className={`${sizeConfig.tag} text-zinc-400 font-semibold tracking-wider uppercase mt-1`}>
          Private Vault
        </span>
      )}
    </div>
  );
};

export const LinkHubMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`w-9 h-9 rounded-lg bg-[#ff9000] text-[#09090b] inline-flex items-center justify-center shrink-0 transition-colors ${className}`}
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

