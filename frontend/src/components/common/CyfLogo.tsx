import React from 'react';

export const CYF_LOGO_SRC = '/assets/aistudio/image_0c74ec08.png';

interface CyfLogoProps {
  /** Pixel diameter of the circular logo mark. */
  size?: number;
  className?: string;
  /** Subtle white ring for contrast on coloured backgrounds (e.g. family sidebars or blue banners). */
  ringed?: boolean;
  alt?: string;
}

/**
 * Circular CYF AVMCC emblem cropped tightly to remove the black square margins
 * around the source PNG while keeping the full blue circle and white mark crisp.
 */
export function CyfLogo({
  size = 36,
  className = '',
  ringed = false,
  alt = 'CYF AVMCC Logo',
}: CyfLogoProps) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full overflow-hidden bg-[#0106B7] ${
        ringed ? 'ring-2 ring-white/90 shadow-sm' : 'shadow-[0_4px_14px_-4px_rgba(1,6,183,0.45)]'
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={CYF_LOGO_SRC}
        alt={alt}
        width={size}
        height={size}
        loading="eager"
        decoding="async"
        className="h-full w-full object-cover scale-[1.16]"
        draggable={false}
      />
    </span>
  );
}
