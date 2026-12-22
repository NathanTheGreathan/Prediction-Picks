import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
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
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export const LeagueFilterBar: React.FC<LeagueFilterBarProps> = ({
  leagueTabs,
  selectedLeague,
  onSelectLeague,
  searchQuery = '',
  onSearchChange,
}) => {
  const [searchOpen, setSearchOpen] = useState(Boolean(searchQuery));
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { scrollRef: leagueScrollRef, dragHandlers: leagueDragHandlers } =
    useDragToScroll<HTMLDivElement>();
  const leagueButtonRefs = useRef<
    Partial<Record<League | 'ALL', HTMLButtonElement | null>>
  >({});

  useEffect(() => {
    if (searchQuery.length > 0 && !searchOpen) {
      setSearchOpen(true);
    }
  }, [searchQuery, searchOpen]);

  useEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) return;
    const activeBtn = leagueButtonRefs.current[selectedLeague];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedLeague, searchOpen]);

  const handleCloseSearch = () => {
    onSearchChange?.('');
    setSearchOpen(false);
  };

  return (
    <div className="bg-[#141519] border-t border-[#272932] lg:border lg:rounded-t-md">
      {searchOpen && onSearchChange ? (
        <div className="h-10 px-2.5 flex items-center gap-2">
          <Search className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                handleCloseSearch();
              }
            }}
            placeholder="Search teams or games..."
            aria-label="Search teams or games"
            className="flex-1 min-w-0 bg-transparent text-[13px] text-[#F5F6F8] placeholder:text-[#6E727D] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCloseSearch}
            aria-label={searchQuery ? 'Clear search and close' : 'Close search'}
            className="h-7 w-7 rounded-md flex items-center justify-center text-[#9A9EA8] hover:text-[#F5F6F8] hover:bg-[#1C1E24] transition-[color,background-color] duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="flex items-stretch">
          {onSearchChange && (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search teams or games"
              title="Search teams or games"
              className="h-10 w-10 border-r border-[#272932] text-[#9A9EA8] hover:text-[#E5C158] hover:bg-[#1C1E24] flex items-center justify-center shrink-0 transition-[color,background-color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <div
            ref={leagueScrollRef}
            role="tablist"
            aria-label="League filter"
            {...leagueDragHandlers}
            className="flex-1 min-w-0 flex items-stretch overflow-x-auto no-scrollbar cursor-grab active:cursor-grabbing select-none px-1.5"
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
      )}
    </div>
  );
};
