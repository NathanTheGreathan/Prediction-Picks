import React, { useEffect, useRef } from 'react';
import { useDragToScroll } from '../hooks/useDragToScroll';
import { Game, League } from '../types/wager';

export const LEAGUE_DISPLAY_ORDER: League[] = [
  'NBA',
  'NFL',
  'NHL',
  'NCAAB',
  'NCAAF',
  'MLB',
  'UFC',
];

export interface LeagueTabItem {
  league: League | 'ALL';
  count: number;
}

export function buildLeagueTabsForSlate(games: Game[]): LeagueTabItem[] {
  const counts = new Map<League, number>();
  LEAGUE_DISPLAY_ORDER.forEach((lg) => counts.set(lg, 0));
  games.forEach((g) => {
    counts.set(g.league, (counts.get(g.league) ?? 0) + 1);
  });

  const activeLeagues = LEAGUE_DISPLAY_ORDER.filter((lg) => (counts.get(lg) ?? 0) > 0);

  return [
    { league: 'ALL', count: games.length },
    ...activeLeagues.map((lg) => ({ league: lg, count: counts.get(lg) ?? 0 })),
  ];
}

interface LeagueFilterBarProps {
  leagueTabs: LeagueTabItem[];
  selectedLeague: League | 'ALL';
  onSelectLeague: (league: League | 'ALL') => void;
}

export const LeagueFilterBar: React.FC<LeagueFilterBarProps> = ({
  leagueTabs,
  selectedLeague,
  onSelectLeague,
}) => {
  const { scrollRef: leagueScrollRef, dragHandlers: leagueDragHandlers } =
    useDragToScroll<HTMLDivElement>();
  const leagueButtonRefs = useRef<
    Partial<Record<League | 'ALL', HTMLButtonElement | null>>
  >({});

  useEffect(() => {
    const activeBtn = leagueButtonRefs.current[selectedLeague];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedLeague]);

  return (
    <div className="bg-[#141519] border-b border-[#272932] lg:border lg:rounded-t-md">
      <div
        ref={leagueScrollRef}
        role="tablist"
        aria-label="League filter"
        {...leagueDragHandlers}
        className="flex items-stretch overflow-x-auto no-scrollbar cursor-grab active:cursor-grabbing select-none px-2"
      >
        {leagueTabs.map(({ league, count }) => {
          const active = selectedLeague === league;
          const isEmpty = league !== 'ALL' && count === 0;

          return (
            <button
              key={league}
              ref={(el) => {
                leagueButtonRefs.current[league] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={isEmpty}
              onClick={() => onSelectLeague(league)}
              className={`h-10 px-3 text-[13px] font-semibold border-b-2 transition-[color,border-color] duration-150 ease-snappy whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#D4AF37] ${
                active
                  ? 'border-[#D4AF37] text-[#F5F6F8]'
                  : isEmpty
                  ? 'border-transparent text-[#4E515B] cursor-default'
                  : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
              }`}
            >
              <span>{league === 'ALL' ? 'All' : league}</span>
              <span
                className={`text-[11px] tabular-nums ${
                  active ? 'text-[#E5C158] font-semibold' : 'text-[#6E727D]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
