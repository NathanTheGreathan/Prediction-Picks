import React, { useId } from 'react';
import { Game, League, PlacedPick } from '../types/wager';
import { getTeamColors } from '../utils/teamColors';

type SportIconLeague = League | 'MLB' | 'NCAAF' | 'NCAAB' | 'UFC';

export interface TeamSportIconProps {
  league: SportIconLeague;
  teamName: string;
  primaryColor: string;
  secondaryColor: string;
  size?: number;
  className?: string;
}

function hexToRelativeLuminance(hex: string): number {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return 0.5;
  }

  const r = Number.parseInt(full.slice(0, 2), 16) / 255;
  const g = Number.parseInt(full.slice(2, 4), 16) / 255;
  const b = Number.parseInt(full.slice(4, 6), 16) / 255;

  const toLinear = (v: number) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export const TeamSportIcon: React.FC<TeamSportIconProps> = ({
  league,
  teamName,
  primaryColor,
  secondaryColor,
  size = 22,
  className = '',
}) => {
  const rawId = useId();
  const clipId = `sport-clip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const primaryLum = hexToRelativeLuminance(primaryColor);
  const secondaryLum = hexToRelativeLuminance(secondaryColor);
  const isVeryDarkPrimary = primaryLum < 0.085;

  const seamColor =
    Math.abs(primaryLum - secondaryLum) < 0.06
      ? primaryLum < 0.35
        ? '#FFFFFF'
        : '#0A1120'
      : secondaryColor;

  const seamLum = hexToRelativeLuminance(seamColor);

  const outerRingStroke = isVeryDarkPrimary
    ? seamLum > 0.22
      ? seamColor
      : 'rgba(255, 255, 255, 0.28)'
    : 'rgba(255, 255, 255, 0.22)';

  const outerRingWidth = isVeryDarkPrimary ? 1.25 : 0.9;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      role="img"
      aria-label={`${teamName} (${league})`}
      className={`shrink-0 ${className}`.trim()}
    >
      <title>{teamName}</title>

      {(league === 'NBA' || league === 'NCAAB') && (
        <>
          <defs>
            <clipPath id={clipId}>
              <circle cx="12" cy="12" r="9.5" />
            </clipPath>
          </defs>
          <circle cx="12" cy="12" r="9.5" fill={primaryColor} />
          <g clipPath={`url(#${clipId})`} stroke={seamColor} strokeWidth="1.45" strokeLinecap="round">
            <line x1="12" y1="2.3" x2="12" y2="21.7" />
            <line x1="2.3" y1="12" x2="21.7" y2="12" />
            <path d="M6.2 4.1 C9.7 8.1 9.7 15.9 6.2 19.9" />
            <path d="M17.8 4.1 C14.3 8.1 14.3 15.9 17.8 19.9" />
          </g>
          <circle
            cx="12"
            cy="12"
            r="9.5"
            stroke={outerRingStroke}
            strokeWidth={outerRingWidth}
          />
        </>
      )}

      {league === 'MLB' && (
        <>
          <defs>
            <clipPath id={clipId}>
              <circle cx="12" cy="12" r="9.5" />
            </clipPath>
          </defs>
          <circle cx="12" cy="12" r="9.5" fill={primaryColor} />
          <g clipPath={`url(#${clipId})`} stroke={seamColor} strokeLinecap="round">
            <path d="M6.7 4.0 C10.3 8.5 10.3 15.5 6.7 20.0" strokeWidth="1.35" />
            <path d="M17.3 4.0 C13.7 8.5 13.7 15.5 17.3 20.0" strokeWidth="1.35" />
            {/* Baseball Stitches */}
            <path
              d="M7.2 6.8 L9.1 7.4 M7.8 9.4 L9.8 9.7 M8.0 12.0 L10.0 12.0 M7.8 14.6 L9.8 14.3 M7.2 17.2 L9.1 16.6"
              strokeWidth="1.1"
            />
            <path
              d="M16.8 6.8 L14.9 7.4 M16.2 9.4 L14.2 9.7 M16.0 12.0 L14.0 12.0 M16.2 14.6 L14.2 14.3 M16.8 17.2 L14.9 16.6"
              strokeWidth="1.1"
            />
          </g>
          <circle
            cx="12"
            cy="12"
            r="9.5"
            stroke={outerRingStroke}
            strokeWidth={outerRingWidth}
          />
        </>
      )}

      {(league === 'NFL' || league === 'NCAAF') && (
        <g transform="rotate(-35 12 12)">
          <defs>
            <clipPath id={clipId}>
              <path d="M2.2 12 C5.8 6.2 18.2 6.2 21.8 12 C18.2 17.8 5.8 17.8 2.2 12 Z" />
            </clipPath>
          </defs>
          <path
            d="M2.2 12 C5.8 6.2 18.2 6.2 21.8 12 C18.2 17.8 5.8 17.8 2.2 12 Z"
            fill={primaryColor}
          />
          <g clipPath={`url(#${clipId})`} stroke={seamColor} strokeLinecap="round">
            <line x1="5.8" y1="6.5" x2="5.8" y2="17.5" strokeWidth="1.55" />
            <line x1="18.2" y1="6.5" x2="18.2" y2="17.5" strokeWidth="1.55" />
            <line x1="8.3" y1="12" x2="15.7" y2="12" strokeWidth="1.35" />
            <line x1="9.6" y1="10.3" x2="9.6" y2="13.7" strokeWidth="1.2" />
            <line x1="11.2" y1="10.3" x2="11.2" y2="13.7" strokeWidth="1.2" />
            <line x1="12.8" y1="10.3" x2="12.8" y2="13.7" strokeWidth="1.2" />
            <line x1="14.4" y1="10.3" x2="14.4" y2="13.7" strokeWidth="1.2" />
          </g>
          <path
            d="M2.2 12 C5.8 6.2 18.2 6.2 21.8 12 C18.2 17.8 5.8 17.8 2.2 12 Z"
            stroke={outerRingStroke}
            strokeWidth={outerRingWidth}
            strokeLinejoin="round"
          />
        </g>
      )}

      {league === 'NHL' && (
        <g transform="rotate(-10 12 12)">
          {/* 3D Puck Cylinder Body */}
          <path
            d="M3.5 9.2 V15.3 C3.5 17.8 7.3 19.5 12 19.5 C16.7 19.5 20.5 17.8 20.5 15.3 V9.2 Z"
            fill={primaryColor}
          />
          {/* Side Specular Highlight */}
          <path
            d="M5.4 12.1 C6.6 12.6 8.0 12.9 9.3 13.0 V18.7 C8.0 18.5 6.6 18.0 5.4 17.4 Z"
            fill={seamColor}
            opacity="0.34"
          />
          <path
            d="M3.5 9.2 V15.3 C3.5 17.8 7.3 19.5 12 19.5 C16.7 19.5 20.5 17.8 20.5 15.3 V9.2"
            stroke={outerRingStroke}
            strokeWidth={outerRingWidth}
            strokeLinejoin="round"
          />
          {/* Top Bevel Face */}
          <ellipse
            cx="12"
            cy="9.2"
            rx="8.5"
            ry="3.7"
            fill={primaryColor}
            stroke={seamColor}
            strokeWidth="1.35"
          />
          {/* Inner Top Rim Highlight */}
          <path
            d="M6.8 8.3 C8.4 7.3 11.4 7.0 14.4 7.4"
            stroke={seamColor}
            strokeWidth="1.0"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>
      )}

      {league === 'UFC' && (
        <>
          <defs>
            <clipPath id={clipId}>
              <polygon points="8.3,3 15.7,3 21,8.3 21,15.7 15.7,21 8.3,21 3,15.7 3,8.3" />
            </clipPath>
          </defs>
          <polygon
            points="8.3,3 15.7,3 21,8.3 21,15.7 15.7,21 8.3,21 3,15.7 3,8.3"
            fill={primaryColor}
          />
          <g clipPath={`url(#${clipId})`} stroke={seamColor} strokeLinecap="round">
            {/* Inner Octagon Mat Ring */}
            <polygon
              points="9.7,6.5 14.3,6.5 17.5,9.7 17.5,14.3 14.3,17.5 9.7,17.5 6.5,14.3 6.5,9.7"
              strokeWidth="1.35"
              fill="none"
            />
            {/* Corner Cage Post Accents */}
            <line x1="8.3" y1="3" x2="9.7" y2="6.5" strokeWidth="1.1" opacity="0.85" />
            <line x1="15.7" y1="3" x2="14.3" y2="6.5" strokeWidth="1.1" opacity="0.85" />
            <line x1="21" y1="8.3" x2="17.5" y2="9.7" strokeWidth="1.1" opacity="0.85" />
            <line x1="21" y1="15.7" x2="17.5" y2="14.3" strokeWidth="1.1" opacity="0.85" />
            <line x1="15.7" y1="21" x2="14.3" y2="17.5" strokeWidth="1.1" opacity="0.85" />
            <line x1="8.3" y1="21" x2="9.7" y2="17.5" strokeWidth="1.1" opacity="0.85" />
            <line x1="3" y1="15.7" x2="6.5" y2="14.3" strokeWidth="1.1" opacity="0.85" />
            <line x1="3" y1="8.3" x2="6.5" y2="9.7" strokeWidth="1.1" opacity="0.85" />
            {/* Center Octagon Mark */}
            <circle cx="12" cy="12" r="2.1" strokeWidth="1.3" />
          </g>
          <polygon
            points="8.3,3 15.7,3 21,8.3 21,15.7 15.7,21 8.3,21 3,15.7 3,8.3"
            stroke={outerRingStroke}
            strokeWidth={outerRingWidth}
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
};

function stripPickSelectionToTeamName(selectionLabel: string): string {
  return selectionLabel
    .replace(/\s+(ML|PK)$/i, '')
    .replace(/\s+[+-]?\d+(?:\.\d+)?$/, '')
    .trim();
}

export const PickSportIcons: React.FC<{
  pick: PlacedPick;
  game?: Game;
  size?: number;
}> = ({ pick, game, size = 20 }) => {
  const parts = pick.matchupLabel.split(/\s*@\s*|\s+v\s+/i).map((s) => s.trim());
  const awayAbbr = game?.away.abbr ?? parts[0] ?? '';
  const homeAbbr = game?.home.abbr ?? parts[1] ?? '';
  const awayName = game ? game.away.fullName || game.away.name : awayAbbr || pick.matchupLabel;
  const homeName = game ? game.home.fullName || game.home.name : homeAbbr || pick.matchupLabel;

  if (pick.market === 'TOTAL') {
    const [awayPrimary, awaySecondary] = getTeamColors(pick.league, awayName, awayAbbr);
    const [homePrimary, homeSecondary] = getTeamColors(pick.league, homeName, homeAbbr);
    const pairSize = Math.max(15, size - 2);
    return (
      <span className="inline-flex items-center -space-x-1.5 shrink-0">
        <TeamSportIcon
          league={pick.league}
          teamName={awayName}
          primaryColor={awayPrimary}
          secondaryColor={awaySecondary}
          size={pairSize}
        />
        <TeamSportIcon
          league={pick.league}
          teamName={homeName}
          primaryColor={homePrimary}
          secondaryColor={homeSecondary}
          size={pairSize}
        />
      </span>
    );
  }

  const pickedTeamName =
    pick.side === 'AWAY'
      ? game
        ? game.away.fullName || game.away.name
        : stripPickSelectionToTeamName(pick.selectionLabel) || awayName
      : game
      ? game.home.fullName || game.home.name
      : stripPickSelectionToTeamName(pick.selectionLabel) || homeName;
  const pickedTeamAbbr = pick.side === 'AWAY' ? awayAbbr : homeAbbr;
  const [primary, secondary] = getTeamColors(pick.league, pickedTeamName, pickedTeamAbbr);

  return (
    <TeamSportIcon
      league={pick.league}
      teamName={pickedTeamName}
      primaryColor={primary}
      secondaryColor={secondary}
      size={size}
    />
  );
};
