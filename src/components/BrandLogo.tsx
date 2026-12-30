import React from 'react';
import { ZENORA_LOGO } from '../data/initialData';

interface BrandLogoProps {
  variant?: 'header' | 'footer';
  className?: string;
}

/**
 * Renders the ZENORA horizontal logo cropped tightly to its visible alpha bounds
 * (source: 1536x1024 RGBA, logo crop box: x=214..1302, y=342..600 -> 1088x258).
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'header', className = '' }) => {
  const sizeClass =
    variant === 'footer'
      ? 'h-11 sm:h-12'
      : 'h-8 sm:h-9 transition-transform duration-200 group-hover:scale-[1.02]';

  return (
    <span
      className={`relative inline-block overflow-hidden aspect-[1088/258] shrink-0 select-none ${sizeClass} ${className}`}
    >
      <img
        src={ZENORA_LOGO}
        alt="ZENORA"
        draggable={false}
        className="pointer-events-none absolute -left-[19.67%] -top-[132.56%] h-auto w-[141.18%] max-w-none select-none"
      />
    </span>
  );
};
