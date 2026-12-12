import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { resolveCategoryIconEntry } from '../utils/categoryIcons.ts';

interface CategoryIconProps {
  name?: string;
  size?: number | string;
  className?: string;
  strokeWidth?: number;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name = 'folder',
  size = 16,
  className = '',
  strokeWidth = 1.9,
}) => {
  const entry = resolveCategoryIconEntry(name);
  const numericSize =
    typeof size === 'number' ? size : Number.parseFloat(String(size)) || 16;

  return (
    <HugeiconsIcon
      icon={entry.icon}
      size={numericSize}
      strokeWidth={strokeWidth}
      color="currentColor"
      className={className}
      aria-hidden="true"
    />
  );
};
