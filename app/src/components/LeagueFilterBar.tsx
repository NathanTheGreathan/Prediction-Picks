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
  variant?: 'dock' | 'inline';
}

export const LeagueFilterBar: React.FC<LeagueFilterBarProps> = ({
  leagueTabs,
  selectedLeague,
  onSelectLeague,
  variant = 'dock',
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

  const wrapperClasses =
    variant === 'inline'
      ? 'bg-[#0C1322] border border-[#1C2A44] rounded-xl p-1'
      : 'bg-[#0A101D]/95 backdrop-blur-md border-t border-[#1C2A44] px-2.5 py-2';

  return (
    <div className={wrapperClasses}>
      <div
        ref={leagueScrollRef}
        role="tablist"
        aria-label="League filter"
        {...leagueDragHandlers}
        className={`flex items-center overflow-x-auto no-scrollbar cursor-grab active:cursor-grabbing select-none ${
          variant === 'inline' ? 'gap-1' : 'gap-1.5'
        }`}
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
              className={`min-h-[40px] px-3.5 py-1.5 text-[13px] font-semibold rounded-lg transition-[background-color,border-color,color,transform] duration-150 ease-snappy whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E] ${
                active
                  ? 'bg-[#DFB94E] text-[#070B14] font-bold shadow-[0_2px_10px_-2px_rgba(223,185,78,0.45)]'
                  : isEmpty
                  ? 'text-[#556684] opacity-55 cursor-default'
                  : variant === 'inline'
                  ? 'text-[#A7B6CC] hover:text-[#F4F7FB] hover:bg-[#111B2E]'
                  : 'bg-[#111B2E] border border-[#1C2A44] text-[#D8E2F0] hover:text-white hover:border-[#2A3E63]'
              }`}
            >
              <span>{league === 'ALL' ? 'All' : league}</span>
              <span
                className={`font-mono text-[12px] tabular-nums ${
                  active ? 'text-[#070B14]/75 font-bold' : 'text-[#8093B0]'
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
