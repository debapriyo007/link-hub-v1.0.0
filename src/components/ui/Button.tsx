import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'solid' | 'flat' | 'bordered' | 'light' | 'ghost';
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'default';
  size?: 'sm' | 'md' | 'lg';
  radius?: 'full' | 'xl' | 'lg' | 'md' | 'none';
  isIconOnly?: boolean;
  startContent?: React.ReactNode;
  endContent?: React.ReactNode;
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'solid',
  color = 'primary',
  size = 'md',
  radius = 'lg',
  isIconOnly = false,
  startContent,
  endContent,
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  // Size classes
  const sizeClasses = {
    sm: isIconOnly ? 'w-8 h-8 p-0 text-xs' : 'h-8 px-3.5 text-xs gap-1.5',
    md: isIconOnly ? 'w-10 h-10 p-0 text-sm' : 'h-10 px-5 text-[13px] font-semibold gap-2',
    lg: isIconOnly ? 'w-12 h-12 p-0 text-base' : 'h-11 px-6 text-sm font-semibold gap-2.5',
  }[size];

  // Radius classes
  const radiusClasses = {
    full: 'rounded-full',
    xl: 'rounded-xl',
    lg: 'rounded-lg',
    md: 'rounded-md',
    none: 'rounded-none',
  }[radius];

  // Variant & Color combinations matching Obsidian Amber design system
  let colorVariantClasses = '';

  if (variant === 'solid') {
    switch (color) {
      case 'primary':
        colorVariantClasses =
          'bg-[#ff9000] hover:bg-[#ffa31a] active:bg-[#e07f00] text-zinc-950 font-bold tracking-[0.01em] shadow-[0_1px_0_rgba(255,255,255,0.22)_inset,0_6px_18px_-6px_rgba(255,144,0,0.48)] hover:shadow-[0_1px_0_rgba(255,255,255,0.28)_inset,0_8px_22px_-6px_rgba(255,144,0,0.62)]';
        break;
      case 'secondary':
        colorVariantClasses = 'bg-zinc-200 hover:bg-zinc-300 text-zinc-900 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-white';
        break;
      case 'success':
        colorVariantClasses = 'bg-[#17c964] hover:bg-[#13a853] text-white shadow-sm';
        break;
      case 'warning':
        colorVariantClasses = 'bg-[#ff9000] hover:bg-[#ffa31a] text-zinc-950 font-bold shadow-sm';
        break;
      case 'danger':
        colorVariantClasses = 'bg-[#ef4444] hover:bg-[#dc2626] text-white shadow-sm';
        break;
      default:
        colorVariantClasses = 'bg-zinc-200 hover:bg-zinc-300 text-zinc-900 border border-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-white shadow-sm dark:border-zinc-700';
    }
  } else if (variant === 'flat') {
    switch (color) {
      case 'primary':
        colorVariantClasses = 'bg-[#ff9000]/15 hover:bg-[#ff9000]/25 text-[#b45309] dark:text-[#ff9000] font-semibold';
        break;
      case 'secondary':
        colorVariantClasses = 'bg-zinc-200/80 hover:bg-zinc-300 text-zinc-800 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 dark:text-zinc-200';
        break;
      case 'success':
        colorVariantClasses = 'bg-[#17c964]/15 hover:bg-[#17c964]/25 text-[#15803d] dark:text-[#17c964]';
        break;
      case 'warning':
        colorVariantClasses = 'bg-[#ff9000]/15 hover:bg-[#ff9000]/25 text-[#b45309] dark:text-[#ff9000]';
        break;
      case 'danger':
        colorVariantClasses = 'bg-[#ef4444]/15 hover:bg-[#ef4444]/25 text-[#dc2626] dark:text-[#ef4444]';
        break;
      default:
        colorVariantClasses = 'bg-zinc-200/80 hover:bg-zinc-300 text-zinc-800 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 dark:text-zinc-200';
    }
  } else if (variant === 'bordered') {
    switch (color) {
      case 'primary':
        colorVariantClasses = 'border border-[#ff9000] hover:bg-[#ff9000]/10 text-[#b45309] dark:text-[#ff9000] font-semibold';
        break;
      case 'danger':
        colorVariantClasses = 'border border-[#ef4444]/40 bg-red-500/10 hover:bg-red-500/20 text-[#dc2626] dark:text-[#f87171] font-semibold';
        break;
      default:
        colorVariantClasses =
          'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.09] dark:hover:border-white/[0.2] dark:hover:text-white';
    }
  } else if (variant === 'light') {
    switch (color) {
      case 'primary':
        colorVariantClasses = 'hover:bg-[#ff9000]/15 text-[#ff9000]';
        break;
      case 'danger':
        colorVariantClasses = 'hover:bg-[#f31260]/10 text-[#f31260]';
        break;
      default:
        colorVariantClasses = 'hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300';
    }
  }

  const displayClass = className.includes('hidden') ? '' : 'inline-flex';

  return (
    <button
      disabled={disabled || isLoading}
      className={`relative ${displayClass} items-center justify-center font-medium transition-all duration-200 cursor-pointer select-none active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed ${sizeClasses} ${radiusClasses} ${colorVariantClasses} ${className}`}
      {...props}
    >
      {isLoading && (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0 mr-1" />
      )}
      {!isLoading && startContent}
      {children}
      {!isLoading && endContent}
    </button>
  );
};
