import React, { useId } from 'react';

interface BrandCrownLogoProps {
  className?: string;
}

/**
 * Pick Royale Primary Mark (Option 1B):
 * Beveled metallic-gold geometric "P" with a 25-degree sliced top-left corner
 * and a parallel 3-point faceted crown separated by a crisp matte gap.
 */
export const BrandCrownLogo: React.FC<BrandCrownLogoProps> = ({
  className = 'w-7 h-7',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradGoldLight = `pr-gl-${uid}`;
  const gradGoldMid = `pr-gm-${uid}`;
  const gradGoldDeep = `pr-gd-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradGoldLight} x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE79C" />
          <stop offset="48%" stopColor="#E5C158" />
          <stop offset="100%" stopColor="#B88E1D" />
        </linearGradient>
        <linearGradient id={gradGoldMid} x1="18" y1="18" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E8C75A" />
          <stop offset="55%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#8F6B10" />
        </linearGradient>
        <linearGradient id={gradGoldDeep} x1="46" y1="20" x2="20" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C89F27" />
          <stop offset="100%" stopColor="#7A5A0B" />
        </linearGradient>
      </defs>

      {/* Tilted 3-point faceted crown locked parallel to sliced top-left corner */}
      <g transform="translate(21 15) rotate(-25) translate(-21 -15)">
        {/* Left crown prong */}
        <path d="M9 11L15 21H20L17 15L9 11Z" fill={`url(#${gradGoldLight})`} />
        {/* Center crown peak (left lit facet + right shaded facet) */}
        <path d="M21 5L16.5 16.5L15 21H21V5Z" fill={`url(#${gradGoldLight})`} />
        <path d="M21 5V21H27L25.5 16.5L21 5Z" fill={`url(#${gradGoldMid})`} />
        {/* Right crown prong */}
        <path d="M33 11L25 15L22 21H27L33 11Z" fill={`url(#${gradGoldDeep})`} />
        {/* Crisp beveled base band */}
        <path d="M14.5 21H27.5L26.5 23.6H15.5L14.5 21Z" fill={`url(#${gradGoldMid})`} />
      </g>

      {/* Geometric beveled "P" with diagonal top-left slice matching the tilted crown */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M21 29.5L35 23H45.2L52 29.8V39.2L45.2 46H29.5V58H21V29.5ZM29.5 31.2V38H42L44 36V33.2L42 31.2H29.5Z"
        fill={`url(#${gradGoldMid})`}
      />

      {/* Lit bevel highlights on top rim and left stem edge */}
      <path
        d="M21 29.5L35 23H45.2L43.2 26.2H35.5L24.5 31.3V55L21 58V29.5Z"
        fill={`url(#${gradGoldLight})`}
        fillOpacity="0.88"
      />

      {/* Shaded bevel facets on outer-right curve and bottom bowl lip */}
      <path
        d="M45.2 23L52 29.8V39.2L45.2 46H29.5L32.2 42.6H43.4L48.4 37.6V31.4L43.2 26.2L45.2 23Z"
        fill={`url(#${gradGoldDeep})`}
        fillOpacity="0.55"
      />

      {/* Crisp bottom stem facet */}
      <path d="M21 58L24.5 55H29.5V58H21Z" fill={`url(#${gradGoldDeep})`} />
    </svg>
  );
};

/**
 * Pick Royale Secondary Geometric Prism Crown (Option 4):
 * Architectural faceted open-prism crown designed to pair with condensed PICK ROYALE typography.
 */
export const BrandPrismCrown: React.FC<BrandCrownLogoProps> = ({
  className = 'w-6 h-5',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradA = `pr-pc-a-${uid}`;
  const gradB = `pr-pc-b-${uid}`;

  return (
    <svg
      viewBox="0 0 64 46"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradA} x1="6" y1="4" x2="58" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE79C" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9B7514" />
        </linearGradient>
        <linearGradient id={gradB} x1="58" y1="6" x2="12" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E5C158" />
          <stop offset="100%" stopColor="#7C5C0C" />
        </linearGradient>
      </defs>

      {/* Outer crown frame */}
      <path
        d="M6 12L15 41H49L58 12L32 34L6 12Z"
        stroke={`url(#${gradA})`}
        strokeWidth="3.8"
        strokeLinejoin="miter"
        strokeMiterlimit="6"
      />
      {/* Tall architectural center peak */}
      <path
        d="M15 41L32 7L49 41"
        stroke={`url(#${gradB})`}
        strokeWidth="3.8"
        strokeLinejoin="miter"
        strokeMiterlimit="6"
      />
      {/* Crisp highlight stroke on center peak */}
      <path
        d="M32 7L15 41"
        stroke="#FCE79C"
        strokeOpacity="0.45"
        strokeWidth="1.4"
      />
    </svg>
  );
};
