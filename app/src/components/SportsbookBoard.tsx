import React, { useEffect, useMemo, useRef } from 'react';
import { ChevronRight, Lock } from 'lucide-react';
import {
  formatAmericanOdds,
  formatCompactFlow,
  formatShortChips,
  formatSpread,
  getMarketKey,
  getSelectionKey,
} from '../engine/bettingEngine';
import { useBoardLiveDeltas } from '../hooks/useBoardLiveDeltas';
import {
  BetSlipItem,
  Game,
  League,
  MarketType,
  OpenGameHeatSummary,
  PlacedPick,
  SelectionSide,
} from '../types/wager';
import { getTeamColors } from '../utils/teamColors';
import { buildLeagueTabsForSlate, LEAGUE_DISPLAY_ORDER } from './LeagueFilterBar';
import { TeamSportIcon } from './TeamSportIcon';

interface SportsbookBoardProps {
  games: Game[];
  selectedLeague: League | 'ALL';
  setSelectedLeague: (league: League | 'ALL') => void;
  betSlip: BetSlipItem[];
  userPicks: PlacedPick[];
  fieldEntryCountByGame: Record<string, number>;
  openGameHeatByGame: Record<string, OpenGameHeatSummary>;
  isSyncing?: boolean;
  recoveringGameIds?: string[];
  searchQuery?: string;
  onClearSearch?: () => void;
  onToggleSelection: (game: Game, market: MarketType, side: SelectionSide) => void;
  onOpenExposure: (game: Game) => void;
}

function isWinningLeg(game: Game, market: MarketType, side: SelectionSide): boolean {
  if (game.status !== 'FINAL' || !game.score) return false;
  const { away, home } = game.score;
  if (market === 'SPREAD') {
    const line = side === 'AWAY' ? game.odds.spread.awayLine : game.odds.spread.homeLine;
    return side === 'AWAY' ? away + line > home : home + line > away;
  }
  if (market === 'MONEYLINE') {
    return side === 'AWAY' ? away > home : home > away;
  }
  const total = away + home;
  return side === 'OVER' ? total > game.odds.total.line : total < game.odds.total.line;
}

/**
 * Truncation guard: scales typography down cleanly for medium names and
 * switches to crisp short codes on compact mobile rows before clipping.
 */
function renderSafeTeamName(
  name: string,
  abbr: string,
  fullName: string,
  hasInlineScore: boolean,
  isEmphasized: boolean
) {
  const colorClass = isEmphasized ? 'text-[#F5F6F8]' : 'text-[#9A9EA8]';
  // Shell stays 430px wide below `lg:` (1024px), so use `lg:` to switch from compact codes to full names.
  const narrowShellBudget = hasInlineScore ? 8 : 11;
  const needsCompactCode = name.length > narrowShellBudget;
  const scaleClass =
    name.length > 10
      ? 'text-[12px] tracking-[-0.015em]'
      : 'text-[13px]';

  return (
    <span
      title={fullName}
      className={`font-semibold leading-tight min-w-0 ${colorClass}`}
    >
      {needsCompactCode ? (
        <>
          <span className="lg:hidden text-[13px] font-bold tracking-[0.01em]">
            {abbr}
          </span>
          <span className={`hidden lg:block truncate ${scaleClass}`}>
            {name}
          </span>
        </>
      ) : (
        <span className={`block truncate ${scaleClass}`}>{name}</span>
      )}
    </span>
  );
}

export const SportsbookBoard: React.FC<SportsbookBoardProps> = ({
  games,
  selectedLeague,
  setSelectedLeague,
  betSlip,
  userPicks,
  fieldEntryCountByGame,
  openGameHeatByGame,
  isSyncing = false,
  recoveringGameIds = [],
  searchQuery = '',
  onClearSearch,
  onToggleSelection,
  onOpenExposure,
}) => {
  const { oddsFlashes, scoreDeltas } = useBoardLiveDeltas(games);

  const recoveringGameSet = useMemo(
    () => new Set(recoveringGameIds),
    [recoveringGameIds]
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredGames = useMemo(() => {
    if (normalizedSearch.length > 0) {
      return games.filter((g) => {
        const haystack = [
          g.league,
          g.away.name,
          g.away.fullName,
          g.away.city,
          g.away.abbr,
          g.home.name,
          g.home.fullName,
          g.home.city,
          g.home.abbr,
          `${g.away.abbr} @ ${g.home.abbr}`,
          `${g.away.name} vs ${g.home.name}`,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedSearch);
      });
    }
    return selectedLeague === 'ALL'
      ? games
      : games.filter((g) => g.league === selectedLeague);
  }, [games, selectedLeague, normalizedSearch]);

  const groupedSections = useMemo(() => {
    const order =
      normalizedSearch.length > 0 || selectedLeague === 'ALL'
        ? LEAGUE_DISPLAY_ORDER
        : [selectedLeague];
    return order
      .map((league) => ({
        league,
        games: filteredGames.filter((g) => g.league === league),
      }))
      .filter((section) => section.games.length > 0);
  }, [filteredGames, selectedLeague, normalizedSearch]);

  const slipKeys = useMemo(() => new Set(betSlip.map((b) => b.key)), [betSlip]);

  // Strict anti-hedging lookup: marketKey -> user's placed pick
  const userPickByMarket = useMemo(() => {
    const map = new Map<string, PlacedPick>();
    userPicks.forEach((p) => {
      map.set(getMarketKey(p.gameId, p.market), p);
    });
    return map;
  }, [userPicks]);

  const userPickedGameIds = useMemo(
    () => new Set(userPicks.map((p) => p.gameId)),
    [userPicks]
  );

  const leagueTabs = useMemo(() => buildLeagueTabsForSlate(games), [games]);
  const availableLeagueTabs = useMemo(
    () =>
      leagueTabs
        .filter((item) => item.league === 'ALL' || item.count > 0)
        .map((item) => item.league),
    [leagueTabs]
  );

  useEffect(() => {
    if (selectedLeague !== 'ALL') {
      const count = games.filter((g) => g.league === selectedLeague).length;
      if (count === 0) {
        setSelectedLeague('ALL');
      }
    }
  }, [selectedLeague, games, setSelectedLeague]);

  const swipeState = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    didSwipe: boolean;
  }>({ active: false, startX: 0, startY: 0, didSwipe: false });

  const handleBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      didSwipe: false,
    };
  };

  const handleBoardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeState.current.active) return;
    const dx = e.clientX - swipeState.current.startX;
    const dy = e.clientY - swipeState.current.startY;
    swipeState.current.active = false;

    if (Math.abs(dx) >= 52 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      swipeState.current.didSwipe = true;
      const currentIdx = availableLeagueTabs.indexOf(selectedLeague);
      if (currentIdx === -1) return;
      if (dx < 0 && currentIdx < availableLeagueTabs.length - 1) {
        setSelectedLeague(availableLeagueTabs[currentIdx + 1]);
      } else if (dx > 0 && currentIdx > 0) {
        setSelectedLeague(availableLeagueTabs[currentIdx - 1]);
      }
    }
  };

  const handleBoardPointerCancel = () => {
    swipeState.current.active = false;
  };

  const handleBoardClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (swipeState.current.didSwipe) {
      e.preventDefault();
      e.stopPropagation();
      swipeState.current.didSwipe = false;
    }
  };

  return (
    <section aria-label="Tournament slate">
      <div
        onPointerDown={handleBoardPointerDown}
        onPointerUp={handleBoardPointerUp}
        onPointerCancel={handleBoardPointerCancel}
        onClickCapture={handleBoardClickCapture}
        className="touch-pan-y select-none"
      >
        {groupedSections.length === 0 ? (
          <div className="bg-[#141519] border-b lg:border lg:border-t-0 border-[#272932] lg:rounded-b-md p-8 text-center space-y-3">
            <p className="text-[14px] font-semibold text-[#F5F6F8]">
              {normalizedSearch
                ? `No games match "${searchQuery.trim()}".`
                : 'No games visible with current league filters.'}
            </p>
            <button
              type="button"
              onClick={() => {
                if (normalizedSearch && onClearSearch) {
                  onClearSearch();
                } else {
                  setSelectedLeague('ALL');
                }
              }}
              className="h-9 px-4 text-[12px] font-bold rounded-md bg-[#D4AF37] text-[#0B0C0E] hover:bg-[#E5C158] active:scale-[0.97] transition-[background-color,scale] duration-[130ms] ease-snappy"
            >
              {normalizedSearch ? 'Clear search' : 'Show all leagues'}
            </button>
          </div>
        ) : (
          <div className="bg-[#141519] border-b lg:border lg:border-t-0 border-[#272932] lg:rounded-b-md divide-y divide-[#272932]">
            {groupedSections.map((section) => (
              <div key={section.league}>
                {/* Sticky Fixed 3-Column Header (Spread | Total | Money — zero reflow across live/final/blowouts) */}
                <div className="sticky top-[77px] lg:top-[117px] z-20 bg-[#0B0C0E] border-b border-[#272932] grid grid-cols-[minmax(0,1fr)_repeat(3,64px)] lg:grid-cols-[minmax(0,1fr)_repeat(3,86px)] gap-1.5 items-center px-3 h-7">
                  <h2 className="text-[12px] font-bold text-[#F5F6F8]">
                    {section.league}
                  </h2>
                  <div className="text-[11px] font-semibold text-[#9A9EA8] text-center">
                    Spread
                  </div>
                  <div className="text-[11px] font-semibold text-[#9A9EA8] text-center">
                    Total
                  </div>
                  <div className="text-[11px] font-semibold text-[#9A9EA8] text-center">
                    Money
                  </div>
                </div>

                {/* High-Density 2-Row Matchup List (isolated stacking context so tiles always scroll under sticky headers) */}
                <div className="relative z-0 isolate divide-y divide-[#272932]">
                  {section.games.map((game) => {
                    const isLockedGame = game.status !== 'UPCOMING';
                    const isFinalGame = game.status === 'FINAL';
                    const isLiveGame = game.status === 'LIVE';
                    const hasUserWager = userPickedGameIds.has(game.id);
                    const exposedCount = fieldEntryCountByGame[game.id] ?? 0;
                    const isRecoveringGame = recoveringGameSet.has(game.id);
                    const showCellShimmer = isRecoveringGame || (isSyncing && !isFinalGame);

                    const [awayPrimary, awaySecondary] = getTeamColors(
                      game.league,
                      game.away.fullName,
                      game.away.abbr
                    );
                    const [homePrimary, homeSecondary] = getTeamColors(
                      game.league,
                      game.home.fullName,
                      game.home.abbr
                    );

                    const awayScore = game.score?.away;
                    const homeScore = game.score?.home;
                    const hasInlineScore =
                      isLockedGame &&
                      (typeof awayScore === 'number' || typeof homeScore === 'number');
                    const awayLeads =
                      typeof awayScore === 'number' &&
                      typeof homeScore === 'number' &&
                      awayScore > homeScore;
                    const homeLeads =
                      typeof awayScore === 'number' &&
                      typeof homeScore === 'number' &&
                      homeScore > awayScore;

                    const awayScoreDelta = scoreDeltas[`${game.id}_AWAY`];
                    const homeScoreDelta = scoreDeltas[`${game.id}_HOME`];

                    const isMarketAvailable = (market: MarketType) => {
                      if (market === 'SPREAD') return game.odds.spread.available;
                      if (market === 'MONEYLINE') return game.odds.moneyline.available;
                      return game.odds.total.available;
                    };

                    const renderPriceTile = (
                      market: MarketType,
                      side: SelectionSide,
                      topLine: string | null,
                      odds: number
                    ) => {
                      const selKey = getSelectionKey(game.id, market, side);
                      const marketKey = getMarketKey(game.id, market);
                      const placedOnMarket = userPickByMarket.get(marketKey);
                      const isThisPlacedSide = placedOnMarket?.side === side;
                      const isHedgeBlocked = Boolean(
                        placedOnMarket && placedOnMarket.side !== side
                      );
                      const isSelected = slipKeys.has(selKey);
                      const won = isWinningLeg(game, market, side);
                      const marketOpen = isMarketAvailable(market);
                      const hasValidClosingPrice = odds !== 0;
                      const flash = oddsFlashes[selKey];

                      // Centered padlock in same-sized tile when locked at tip, anti-hedged, or suspended
                      const showPadlock =
                        isHedgeBlocked ||
                        (isLockedGame && !isThisPlacedSide && !(isFinalGame && hasValidClosingPrice)) ||
                        (!isLockedGame && !marketOpen && !isThisPlacedSide);

                      const lockReason = isHedgeBlocked
                        ? 'Locked — one side per market'
                        : isLockedGame
                        ? 'Locked at tip'
                        : 'Suspended';

                      const disabled = isLockedGame || Boolean(placedOnMarket) || !marketOpen;

                      const tileLabel = showPadlock
                        ? lockReason
                        : isThisPlacedSide
                        ? `Locked pick: ${formatShortChips(placedOnMarket!.stake)}`
                        : topLine
                        ? `${topLine} at ${formatAmericanOdds(odds)}`
                        : formatAmericanOdds(odds);

                      return (
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => onToggleSelection(game, market, side)}
                          aria-pressed={isSelected}
                          aria-label={tileLabel}
                          title={tileLabel}
                          className={`relative w-full h-[44px] px-1 rounded-md border text-center tabular-nums transition-[background-color,border-color,color,scale] duration-[130ms] ease-snappy flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37] ${
                            isSelected
                              ? 'bg-[#D4AF37]/[0.14] border-[#D4AF37] text-[#E5C158] active:scale-[0.97]'
                              : won
                              ? 'bg-[#22C55E]/[0.14] border-[#22C55E]/65 text-[#22C55E]'
                              : isThisPlacedSide
                              ? 'bg-[#1C1E24] border-[#D4AF37]/75 text-[#E5C158] cursor-not-allowed'
                              : showPadlock
                              ? 'bg-[#111216] border-[#23252E] text-[#5C606B] cursor-not-allowed'
                              : isLockedGame
                              ? 'bg-[#141519] border-[#23252E] text-[#6E727D] cursor-not-allowed'
                              : 'bg-[#1C1E24] border-[#272932] text-[#F5F6F8] hover:border-[#3E4150] hover:bg-[#23262F] active:scale-[0.97]'
                          }`}
                        >
                          {/* Compositor-only Odds Flash (Steam/Drift) overlay — preserves gold slip border */}
                          {flash && !showPadlock && (
                            <span
                              key={`flash-${flash.seq}`}
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 rounded-[5px] animate-odds-flash ${
                                flash.dir === 'drift' ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                              }`}
                            />
                          )}

                          {/* Cell-level compositor Sync Shimmer during reconnect or ODDS_CHANGED recovery */}
                          {showCellShimmer && !isFinalGame && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-[5px] overflow-hidden"
                            >
                              <span className="block w-full h-full sync-shimmer-bar" />
                            </span>
                          )}

                          {/* Fast 0.96 -> 1 Lock/Price Crossfade inside fixed 44px tile (zero reflow) */}
                          <span
                            key={showPadlock ? 'lock' : 'price'}
                            className="relative z-[2] flex flex-col items-center justify-center animate-tile-swap"
                          >
                            {showPadlock ? (
                              <Lock
                                className={`w-3.5 h-3.5 ${
                                  isHedgeBlocked ? 'text-[#EF4444]/75' : 'text-[#5C606B]'
                                }`}
                                aria-hidden="true"
                              />
                            ) : topLine === null ? (
                              <span
                                className={`text-[12px] font-bold leading-none ${
                                  isSelected || isThisPlacedSide
                                    ? 'text-[#E5C158]'
                                    : won
                                    ? 'text-[#22C55E]'
                                    : isLockedGame
                                    ? 'text-[#9A9EA8]'
                                    : 'text-[#F5F6F8]'
                                }`}
                              >
                                {formatAmericanOdds(odds)}
                              </span>
                            ) : (
                              <>
                                <span
                                  className={`text-[12px] font-bold leading-tight ${
                                    isSelected || isThisPlacedSide
                                      ? 'text-[#E5C158]'
                                      : won
                                      ? 'text-[#22C55E]'
                                      : isLockedGame
                                      ? 'text-[#9A9EA8]'
                                      : 'text-[#F5F6F8]'
                                  }`}
                                >
                                  {topLine}
                                </span>
                                <span
                                  className={`text-[11px] font-medium leading-tight mt-0.5 ${
                                    isSelected || isThisPlacedSide
                                      ? 'text-[#E5C158]/85'
                                      : won
                                      ? 'text-[#22C55E]/85'
                                      : 'text-[#9A9EA8]'
                                  }`}
                                >
                                  {formatAmericanOdds(odds)}
                                </span>
                              </>
                            )}
                          </span>

                          {isThisPlacedSide && placedOnMarket && (
                            <span className="absolute -top-1.5 right-1 z-[3] px-1 rounded-[3px] bg-[#D4AF37] text-[#0B0C0E] text-[9px] font-bold leading-tight">
                              {formatShortChips(placedOnMarket.stake)}
                            </span>
                          )}
                        </button>
                      );
                    };

                    const heat = openGameHeatByGame[game.id];
                    const hasFlow = Boolean(heat && heat.totalChips > 0);
                    const rowAccentClass = hasUserWager
                      ? 'border-l-2 border-l-[#D4AF37]'
                      : '';

                    return (
                      <article
                        key={game.id}
                        className={`bg-[#141519] ${rowAccentClass}`}
                      >
                        <div className="px-3 py-2 space-y-1.5">
                          {/* Away Row — Fixed 3-Column Grid Across All States */}
                          <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,64px)] lg:grid-cols-[minmax(0,1fr)_repeat(3,86px)] gap-1.5 items-center">
                            <button
                              type="button"
                              onClick={() => onOpenExposure(game)}
                              aria-label={`View ${isLockedGame ? 'revealed picks' : 'anonymized splits'} for ${game.away.name} at ${game.home.name}`}
                              className="flex items-center justify-between gap-1.5 min-w-0 pr-1 py-0.5 text-left rounded hover:bg-[#1C1E24] transition-[background-color] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37]"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <TeamSportIcon
                                  league={game.league}
                                  teamName={game.away.fullName}
                                  abbr={game.away.abbr}
                                  primaryColor={awayPrimary}
                                  secondaryColor={awaySecondary}
                                  size={22}
                                />
                                {renderSafeTeamName(
                                  game.away.name,
                                  game.away.abbr,
                                  game.away.fullName,
                                  hasInlineScore,
                                  !isLockedGame || awayLeads
                                )}
                              </div>
                              {hasInlineScore && (
                                <span className="relative inline-flex items-center justify-end min-w-[24px] px-1 rounded shrink-0">
                                  {awayScoreDelta && (
                                    <span
                                      key={`away-hl-${awayScoreDelta.seq}`}
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-0 rounded bg-[#D4AF37] animate-score-highlight"
                                    />
                                  )}
                                  <span
                                    key={awayScoreDelta ? `away-pop-${awayScoreDelta.seq}` : 'away-rest'}
                                    className={`relative font-broadcast text-[19px] font-bold leading-none tabular-nums inline-block ${
                                      awayScoreDelta ? 'animate-score-pop' : ''
                                    } ${awayLeads ? 'text-[#F5F6F8]' : 'text-[#9A9EA8]'}`}
                                  >
                                    {typeof awayScore === 'number' ? awayScore : '--'}
                                  </span>
                                </span>
                              )}
                            </button>

                            {renderPriceTile(
                              'SPREAD',
                              'AWAY',
                              formatSpread(game.odds.spread.awayLine),
                              game.odds.spread.awayOdds
                            )}
                            {renderPriceTile(
                              'TOTAL',
                              'OVER',
                              `o${game.odds.total.line}`,
                              game.odds.total.overOdds
                            )}
                            {renderPriceTile(
                              'MONEYLINE',
                              'AWAY',
                              null,
                              game.odds.moneyline.awayOdds
                            )}
                          </div>

                          {/* Home Row — Fixed 3-Column Grid Across All States */}
                          <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,64px)] lg:grid-cols-[minmax(0,1fr)_repeat(3,86px)] gap-1.5 items-center">
                            <button
                              type="button"
                              onClick={() => onOpenExposure(game)}
                              aria-label={`View ${isLockedGame ? 'revealed picks' : 'anonymized splits'} for ${game.away.name} at ${game.home.name}`}
                              className="flex items-center justify-between gap-1.5 min-w-0 pr-1 py-0.5 text-left rounded hover:bg-[#1C1E24] transition-[background-color] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37]"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <TeamSportIcon
                                  league={game.league}
                                  teamName={game.home.fullName}
                                  abbr={game.home.abbr}
                                  primaryColor={homePrimary}
                                  secondaryColor={homeSecondary}
                                  size={22}
                                />
                                {renderSafeTeamName(
                                  game.home.name,
                                  game.home.abbr,
                                  game.home.fullName,
                                  hasInlineScore,
                                  !isLockedGame || homeLeads
                                )}
                              </div>
                              {hasInlineScore && (
                                <span className="relative inline-flex items-center justify-end min-w-[24px] px-1 rounded shrink-0">
                                  {homeScoreDelta && (
                                    <span
                                      key={`home-hl-${homeScoreDelta.seq}`}
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-0 rounded bg-[#D4AF37] animate-score-highlight"
                                    />
                                  )}
                                  <span
                                    key={homeScoreDelta ? `home-pop-${homeScoreDelta.seq}` : 'home-rest'}
                                    className={`relative font-broadcast text-[19px] font-bold leading-none tabular-nums inline-block ${
                                      homeScoreDelta ? 'animate-score-pop' : ''
                                    } ${homeLeads ? 'text-[#F5F6F8]' : 'text-[#9A9EA8]'}`}
                                  >
                                    {typeof homeScore === 'number' ? homeScore : '--'}
                                  </span>
                                </span>
                              )}
                            </button>

                            {renderPriceTile(
                              'SPREAD',
                              'HOME',
                              formatSpread(game.odds.spread.homeLine),
                              game.odds.spread.homeOdds
                            )}
                            {renderPriceTile(
                              'TOTAL',
                              'UNDER',
                              `u${game.odds.total.line}`,
                              game.odds.total.underOdds
                            )}
                            {renderPriceTile(
                              'MONEYLINE',
                              'HOME',
                              null,
                              game.odds.moneyline.homeOdds
                            )}
                          </div>
                        </div>

                        {/* Footer Strip: Live Beacon + Clock/Period + Status Badge + Splits/Exposure Trigger */}
                        <button
                          type="button"
                          onClick={() => onOpenExposure(game)}
                          aria-label={`Open ${isLockedGame ? 'field exposure' : 'anonymized splits'} for ${game.away.name} at ${game.home.name}`}
                          className="w-full px-3 py-1 bg-[#101114] hover:bg-[#181A20] border-t border-[#20222A] flex items-center justify-between gap-2 text-[11px] tabular-nums text-left transition-[background-color] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            {isLiveGame ? (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-[#22C55E] shrink-0">
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-live-beacon"
                                  aria-hidden="true"
                                />
                                <span>{game.liveNote || 'Live'}</span>
                              </span>
                            ) : isFinalGame ? (
                              <span className="font-semibold text-[#9A9EA8] shrink-0">
                                {game.liveNote || 'Final'}
                              </span>
                            ) : (
                              <span className="text-[#9A9EA8] shrink-0">
                                {game.startTimeLabel}
                              </span>
                            )}

                            {hasUserWager && (
                              <span className="px-1.5 py-px rounded-[3px] bg-[#D4AF37]/[0.16] border border-[#D4AF37]/60 text-[10px] font-bold text-[#E5C158] leading-tight shrink-0">
                                Active
                              </span>
                            )}

                            {!isLockedGame && hasFlow && heat && (
                              <span className="text-[#9A9EA8] truncate">
                                · <strong className="text-[#F5F6F8]">{heat.spreadSplitPct}%</strong>{' '}
                                {game.away.abbr} ({formatCompactFlow(heat.totalChips)})
                              </span>
                            )}
                          </div>

                          <span
                            className={`inline-flex items-center gap-0.5 font-semibold shrink-0 ${
                              isLockedGame || hasUserWager ? 'text-[#E5C158]' : 'text-[#9A9EA8]'
                            }`}
                          >
                            <span>
                              {isLockedGame
                                ? `${exposedCount} revealed`
                                : 'Splits'}
                            </span>
                            <ChevronRight className="w-3 h-3" aria-hidden="true" />
                          </span>
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
