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
    <div className="bg-[#0A1120]/95 backdrop-blur-md border-t border-[#1E2E4A] px-2 py-1.5">
      <div
        ref={leagueScrollRef}
        role="tablist"
        aria-label="League filter"
        {...leagueDragHandlers}
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar cursor-grab active:cursor-grabbing select-none"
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
              className={`min-h-[44px] px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center justify-center active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                active
                  ? 'bg-[#D4AF37] border-[#E5C158] text-[#0A1120] font-bold'
                  : isEmpty
                  ? 'bg-[#0A1120] border-[#192338] text-[#4B5B78] opacity-55 cursor-default'
                  : 'bg-[#131E33] border-[#1E2E4A] text-slate-100 hover:text-white hover:border-[#38BDF8]/50'
              }`}
            >
              {league === 'ALL' ? `All (${count})` : `${league} (${count})`}
            </button>
          );
        })}
      </div>
    </div>
  );
};
