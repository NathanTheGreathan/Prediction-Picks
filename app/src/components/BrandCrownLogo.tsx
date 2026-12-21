import React from 'react';

interface BrandCrownLogoProps {
  className?: string;
}

export const BrandCrownLogo: React.FC<BrandCrownLogoProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      viewBox="0 0 64 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="goldLeft" x1="8" y1="12" x2="32" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6DC7A" />
          <stop offset="55%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9B7514" />
        </linearGradient>
        <linearGradient id="goldRight" x1="56" y1="12" x2="32" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6C34C" />
          <stop offset="60%" stopColor="#B88E1D" />
          <stop offset="100%" stopColor="#7C5C0C" />
        </linearGradient>
        <linearGradient id="goldCenter" x1="32" y1="4" x2="32" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE79C" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A67E16" />
        </linearGradient>
      </defs>
      {/* Left wing of W-Crown */}
      <path d="M4 12L17 48L24 38L16 19L4 12Z" fill="url(#goldLeft)" />
      {/* Right wing of W-Crown */}
      <path d="M60 12L47 48L40 38L48 19L60 12Z" fill="url(#goldRight)" />
      {/* Center peak & inner W folds */}
      <path d="M32 4L20 31L17 48L32 28L47 48L44 31L32 4Z" fill="url(#goldCenter)" />
      <path d="M32 4L32 28L47 48L44 31L32 4Z" fill="#000000" fillOpacity="0.16" />
    </svg>
  );
};
