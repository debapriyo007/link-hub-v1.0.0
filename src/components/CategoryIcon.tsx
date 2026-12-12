import React from 'react';
import type { IconType } from 'react-icons';
import {
  PiFilmSlateDuotone,
  PiTelevisionDuotone,
  PiVideoCameraDuotone,
  PiGraduationCapDuotone,
  PiBookOpenTextDuotone,
  PiBookBookmarkDuotone,
  PiFileTextDuotone,
  PiCompassDuotone,
  PiGlobeHemisphereWestDuotone,
  PiBriefcaseDuotone,
  PiFolderOpenDuotone,
  PiBookmarkSimpleDuotone,
  PiCodeDuotone,
  PiTerminalWindowDuotone,
  PiSparkleDuotone,
  PiStackDuotone,
  PiHeadphonesDuotone,
  PiGameControllerDuotone,
  PiCpuDuotone,
  PiStarDuotone,
  PiTagDuotone,
  PiLinkSimpleDuotone,
  PiShieldCheckDuotone,
  PiFlameDuotone,
  PiRocketLaunchDuotone,
  PiPaletteDuotone,
  PiDatabaseDuotone,
  PiTargetDuotone,
  PiCheckSquareOffsetDuotone,
  PiCalendarDotsDuotone,
  PiClockDuotone,
  PiLightningDuotone,
  PiTrendUpDuotone,
  PiLightbulbFilamentDuotone,
  PiWalletDuotone,
  PiRobotDuotone,
  PiShoppingBagOpenDuotone,
  PiHeartbeatDuotone,
  PiTrophyDuotone,
  PiLockKeyDuotone,
} from 'react-icons/pi';

interface CategoryIconProps extends React.SVGProps<SVGSVGElement> {
  name?: string;
  size?: number | string;
  className?: string;
}

const EighteenPlusIcon: React.FC<{ size?: number | string; className?: string }> = ({
  size = 16,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="2.25"
      y="4.25"
      width="19.5"
      height="15.5"
      rx="4.2"
      fill="currentColor"
      fillOpacity="0.18"
    />
    <path d="M6.5 9.5v5" />
    <circle cx="11.5" cy="10.6" r="1.35" />
    <circle cx="11.5" cy="13.4" r="1.45" />
    <path d="M16.8 10.5v3" />
    <path d="M15.3 12h3" />
  </svg>
);

type CategoryIconComponent = IconType | React.FC<{ size?: number | string; className?: string }>;

const ICON_MAP: Record<string, CategoryIconComponent> = {
  entertainment: PiFilmSlateDuotone,
  clapperboard: PiFilmSlateDuotone,
  film: PiFilmSlateDuotone,
  tv: PiTelevisionDuotone,
  video: PiVideoCameraDuotone,
  study: PiGraduationCapDuotone,
  'graduation-cap': PiGraduationCapDuotone,
  education: PiBookOpenTextDuotone,
  book: PiBookOpenTextDuotone,
  'book-open': PiBookOpenTextDuotone,
  documentation: PiFileTextDuotone,
  docs: PiFileTextDuotone,
  information: PiCompassDuotone,
  compass: PiCompassDuotone,
  globe: PiGlobeHemisphereWestDuotone,
  work: PiBriefcaseDuotone,
  briefcase: PiBriefcaseDuotone,
  folder: PiFolderOpenDuotone,
  reading: PiBookBookmarkDuotone,
  bookmark: PiBookBookmarkDuotone,
  article: PiFileTextDuotone,
  development: PiCodeDuotone,
  code: PiCodeDuotone,
  dev: PiCodeDuotone,
  terminal: PiTerminalWindowDuotone,
  sparkles: PiSparkleDuotone,
  layers: PiStackDuotone,
  music: PiHeadphonesDuotone,
  headphones: PiHeadphonesDuotone,
  gaming: PiGameControllerDuotone,
  tech: PiCpuDuotone,
  star: PiStarDuotone,
  tag: PiTagDuotone,
  link: PiLinkSimpleDuotone,
  shield: PiShieldCheckDuotone,
  flame: PiFlameDuotone,
  rocket: PiRocketLaunchDuotone,
  palette: PiPaletteDuotone,
  design: PiPaletteDuotone,
  database: PiDatabaseDuotone,
  '18+': EighteenPlusIcon,
  adult: EighteenPlusIcon,
  eighteen: EighteenPlusIcon,
  target: PiTargetDuotone,
  'check-square': PiCheckSquareOffsetDuotone,
  tasks: PiCheckSquareOffsetDuotone,
  calendar: PiCalendarDotsDuotone,
  clock: PiClockDuotone,
  zap: PiLightningDuotone,
  'trending-up': PiTrendUpDuotone,
  analytics: PiTrendUpDuotone,
  lightbulb: PiLightbulbFilamentDuotone,
  ideas: PiLightbulbFilamentDuotone,
  wallet: PiWalletDuotone,
  finance: PiWalletDuotone,
  bot: PiRobotDuotone,
  ai: PiRobotDuotone,
  shopping: PiShoppingBagOpenDuotone,
  heart: PiHeartbeatDuotone,
  health: PiHeartbeatDuotone,
  trophy: PiTrophyDuotone,
  lock: PiLockKeyDuotone,
  film_raw: PiFilmSlateDuotone,
  bookmark_raw: PiBookmarkSimpleDuotone,
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name = 'folder',
  size = 16,
  className = '',
  ...props
}) => {
  const normalized = (name || '').toLowerCase().trim();
  const IconComponent = ICON_MAP[normalized] || PiFolderOpenDuotone;
  return <IconComponent size={size} className={className} {...props} />;
};
