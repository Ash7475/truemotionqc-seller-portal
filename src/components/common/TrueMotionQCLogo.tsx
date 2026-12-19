import React from 'react';

export interface TrueMotionQCLogoProps {
  variant?: 'dark' | 'light' | 'artisanal' | 'sidebar' | 'burgundy' | 'cobalt';
  compact?: boolean;
  showTagline?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'sidebar';
}

export const TrueMotionQCLogo: React.FC<TrueMotionQCLogoProps> = ({
  variant = 'cobalt',
  compact = false,
  showTagline = true,
  className = '',
  size = 'md',
}) => {
  const isDarkSurface = variant === 'dark' || variant === 'burgundy';

  const imgSizeClass = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-10 h-10 rounded-xl',
    lg: 'w-11 h-11 rounded-xl',
    sidebar: 'w-9 h-9 rounded-xl',
  }[size];

  const wordmarkColor = isDarkSurface ? 'text-white' : 'text-[#0B1A4B]';
  const tagColor = isDarkSurface ? 'text-[#93C5FD]' : 'text-[#64748B]';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src="/tm-logo.webp"
        alt="TrueMotion QC"
        width={44}
        height={44}
        decoding="async"
        fetchPriority="high"
        className={`${imgSizeClass} object-cover shrink-0 shadow-xs`}
      />

      {!compact && (
        <div className="flex flex-col min-w-0 justify-center">
          <div className="flex items-center gap-1.5">
            <span className={`font-sans text-[19px] font-bold tracking-tight leading-none ${wordmarkColor}`}>
              TrueMotion
            </span>
            <span
              className={`text-[9.5px] font-mono font-bold tracking-wider px-1.5 py-0.5 rounded leading-none ${
                isDarkSurface
                  ? 'bg-[#0A22B8] text-white border border-white/25'
                  : 'bg-[#0A22B8] text-white'
              }`}
            >
              QC
            </span>
          </div>
          {showTagline && (
            <span className={`text-[8.5px] tracking-[0.2em] font-semibold uppercase mt-0.5 ${tagColor}`}>
              SELLER ATELIER
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const TradeMartLogo = TrueMotionQCLogo;
export const TrueMotionLogo = TrueMotionQCLogo;
export type TradeMartLogoProps = TrueMotionQCLogoProps;
