import React, { useEffect, useMemo, useRef } from 'react';
import { BarChart3, Lock } from 'lucide-react';
import {
  formatAmericanOdds,
  formatCompactFlow,
  formatShortChips,
  formatSpread,
  getMarketKey,
  getSelectionKey,
} from '../engine/bettingEngine';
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

export const SportsbookBoard: React.FC<SportsbookBoardProps> = ({
  games,
  selectedLeague,
  setSelectedLeague,
  betSlip,
  userPicks,
  fieldEntryCountByGame,
  openGameHeatByGame,
  onToggleSelection,
  onOpenExposure,
}) => {
  const filteredGames = useMemo(
    () =>
      selectedLeague === 'ALL'
        ? games
        : games.filter((g) => g.league === selectedLeague),
    [games, selectedLeague]
  );

  const groupedSections = useMemo(() => {
    const order = selectedLeague === 'ALL' ? LEAGUE_DISPLAY_ORDER : [selectedLeague];
    return order
      .map((league) => ({
        league,
        games: filteredGames.filter((g) => g.league === league),
      }))
      .filter((section) => section.games.length > 0);
  }, [filteredGames, selectedLeague]);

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
    <section aria-label="Tournament slate" className="space-y-4">
      <div
        onPointerDown={handleBoardPointerDown}
        onPointerUp={handleBoardPointerUp}
        onPointerCancel={handleBoardPointerCancel}
        onClickCapture={handleBoardClickCapture}
        className="touch-pan-y select-none"
      >
        {groupedSections.length === 0 ? (
          <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl p-8 text-center space-y-3 surface-elevated">
            <p className="text-[14px] font-semibold text-[#F4F7FB]">
              No games visible with current league filters.
            </p>
            <button
              type="button"
              onClick={() => setSelectedLeague('ALL')}
              className="h-10 px-4 text-[13px] font-bold rounded-xl bg-[#DFB94E] text-[#070B14] hover:bg-[#EACA6B] transition-[background-color,transform] duration-150 ease-snappy active:scale-[0.98]"
            >
              Show all leagues
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedSections.map((section) => {
              const allStartedOrFinal = section.games.every(
                (g) => g.status !== 'UPCOMING'
              );

              return (
                <div key={section.league} className="space-y-2.5">
                  {/* Aligned League & Market Column Header */}
                  <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,66px)] sm:grid-cols-[minmax(0,1fr)_repeat(3,88px)] gap-1.5 sm:gap-2 items-center px-3">
                    <h2 className="text-[15px] font-extrabold tracking-[-0.015em] text-[#38BDF8]">
                      {section.league}
                    </h2>
                    {allStartedOrFinal ? (
                      <>
                        <div className="col-span-2" />
                        <div className="text-[12px] font-medium text-[#8093B0] text-center">
                          Score
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-[12px] font-medium text-[#8093B0] text-center">
                          Spread
                        </div>
                        <div className="text-[12px] font-medium text-[#8093B0] text-center">
                          ML
                        </div>
                        <div className="text-[12px] font-medium text-[#8093B0] text-center">
                          Total
                        </div>
                      </>
                    )}
                  </div>

                  {/* Game Cards */}
                  <div className="space-y-2.5">
                    {section.games.map((game) => {
                      const isLockedGame = game.status !== 'UPCOMING';
                      const hasUserWager = userPickedGameIds.has(game.id);
                      const exposedCount = fieldEntryCountByGame[game.id] ?? 0;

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
                      const awayLeads =
                        typeof awayScore === 'number' &&
                        typeof homeScore === 'number' &&
                        awayScore > homeScore;
                      const homeLeads =
                        typeof awayScore === 'number' &&
                        typeof homeScore === 'number' &&
                        homeScore > awayScore;

                      const isMarketAvailable = (market: MarketType) => {
                        if (market === 'SPREAD') return game.odds.spread.available;
                        if (market === 'MONEYLINE') return game.odds.moneyline.available;
                        return game.odds.total.available;
                      };

                      const renderOddsPill = (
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
                        const disabled = isLockedGame || Boolean(placedOnMarket) || !marketOpen;

                        return (
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onToggleSelection(game, market, side)}
                            aria-pressed={isSelected}
                            title={
                              isThisPlacedSide
                                ? `Final wager: ${formatShortChips(placedOnMarket!.stake)}`
                                : isHedgeBlocked
                                ? 'Locked by anti-hedging rule'
                                : !marketOpen
                                ? 'Line unavailable or stale'
                                : undefined
                            }
                            className={`relative w-full min-h-[46px] px-1 rounded-xl border text-center transition-[background-color,border-color,color,transform] duration-150 ease-snappy flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E] ${
                              isSelected
                                ? 'bg-[#DFB94E] border-[#EACA6B] text-[#070B14] font-bold shadow-[0_4px_14px_-4px_rgba(223,185,78,0.55)] active:scale-[0.97]'
                                : won
                                ? 'bg-[#22C55E]/15 border-[#22C55E]/55 text-[#22C55E]'
                                : isThisPlacedSide
                                ? 'bg-[#38BDF8]/14 border-[#38BDF8]/55 text-[#38BDF8] cursor-not-allowed'
                                : isHedgeBlocked
                                ? 'bg-[#070B14] border-[#172236] text-[#556684] cursor-not-allowed'
                                : isLockedGame || !marketOpen
                                ? 'bg-[#09101E] border-[#172236] text-[#556684] cursor-not-allowed'
                                : 'bg-[#09101E] border-[#1C2A44] text-[#F4F7FB] hover:border-[#DFB94E]/60 hover:bg-[#15233C] active:scale-[0.97]'
                            }`}
                          >
                            {isHedgeBlocked ? (
                              <span className="flex flex-col items-center justify-center leading-none gap-0.5">
                                <Lock className="w-3.5 h-3.5 text-[#F87171]/75" aria-hidden="true" />
                                <span className="text-[10px] font-mono text-[#6B7E9E]">Locked</span>
                              </span>
                            ) : !marketOpen && !isThisPlacedSide ? (
                              <span className="font-mono text-[12px] font-semibold text-[#556684] leading-none">
                                --
                              </span>
                            ) : topLine === null ? (
                              <span
                                className={`font-mono text-[13px] font-bold tabular-nums leading-none ${
                                  isSelected
                                    ? 'text-[#070B14]'
                                    : won
                                    ? 'text-[#22C55E]'
                                    : isThisPlacedSide
                                    ? 'text-[#38BDF8]'
                                    : 'text-[#F4F7FB]'
                                }`}
                              >
                                {formatAmericanOdds(odds)}
                              </span>
                            ) : (
                              <>
                                <span
                                  className={`font-mono text-[12px] sm:text-[13px] font-bold tabular-nums leading-tight ${
                                    isSelected
                                      ? 'text-[#070B14]'
                                      : won
                                      ? 'text-[#22C55E]'
                                      : isThisPlacedSide
                                      ? 'text-[#38BDF8]'
                                      : 'text-[#F4F7FB]'
                                  }`}
                                >
                                  {topLine}
                                </span>
                                <span
                                  className={`font-mono text-[11px] sm:text-[12px] font-medium tabular-nums leading-tight mt-0.5 ${
                                    isSelected
                                      ? 'text-[#070B14]/80 font-semibold'
                                      : won
                                      ? 'text-[#22C55E]/90'
                                      : isThisPlacedSide
                                      ? 'text-[#38BDF8]/85'
                                      : 'text-[#7DD3FC]'
                                  }`}
                                >
                                  {formatAmericanOdds(odds)}
                                </span>
                              </>
                            )}

                            {isThisPlacedSide && placedOnMarket && (
                              <span
                                className={`absolute -top-2 right-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold leading-none tabular-nums ring-2 ring-[#111B2E] ${
                                  isSelected
                                    ? 'bg-[#070B14] text-[#DFB94E]'
                                    : 'bg-[#38BDF8] text-[#070B14]'
                                }`}
                              >
                                {formatShortChips(placedOnMarket.stake)}
                              </span>
                            )}
                          </button>
                        );
                      };

                      const renderScoreCell = (
                        scoreVal: number | undefined,
                        isLeading: boolean
                      ) => (
                        <div
                          className={`w-[66px] sm:w-[88px] h-[46px] rounded-xl border flex items-center justify-center font-mono text-[18px] font-bold tabular-nums shrink-0 ${
                            isLeading
                              ? 'bg-[#09101E] border-[#2A3E63] text-[#F4F7FB]'
                              : 'bg-[#09101E] border-[#1C2A44] text-[#8093B0]'
                          }`}
                        >
                          {typeof scoreVal === 'number' ? scoreVal : '--'}
                        </div>
                      );

                      const cardClasses = `bg-[#111B2E] rounded-2xl overflow-hidden transition-[border-color,background-color] duration-150 ease-snappy w-full text-left surface-elevated ${
                        hasUserWager
                          ? 'border border-[#DFB94E]/50 border-l-[3px] border-l-[#DFB94E]'
                          : 'border border-[#1C2A44]'
                      }`;

                      if (isLockedGame) {
                        return (
                          <button
                            key={game.id}
                            type="button"
                            onClick={() => onOpenExposure(game)}
                            className={`${cardClasses} hover:border-[#38BDF8]/65 active:scale-[0.995] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E]`}
                          >
                            <div className="px-3 py-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  <TeamSportIcon
                                    league={game.league}
                                    teamName={game.away.fullName}
                                    primaryColor={awayPrimary}
                                    secondaryColor={awaySecondary}
                                    size={24}
                                  />
                                  <div className="min-w-0 leading-tight">
                                    <div
                                      className={`text-[14px] font-semibold truncate ${
                                        awayLeads ? 'text-[#F4F7FB]' : 'text-[#A7B6CC]'
                                      }`}
                                    >
                                      {game.away.name}
                                    </div>
                                    <div className="text-[12px] font-mono text-[#8093B0] tabular-nums">
                                      {game.away.record}
                                    </div>
                                  </div>
                                </div>
                                {renderScoreCell(awayScore, awayLeads)}
                              </div>

                              <div className="my-2 flex items-center gap-2">
                                <span className="w-6 text-center font-mono text-[11px] font-semibold text-[#6B7E9E] leading-none shrink-0">
                                  @
                                </span>
                                <div className="h-px flex-1 bg-[#1C2A44]" />
                              </div>

                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  <TeamSportIcon
                                    league={game.league}
                                    teamName={game.home.fullName}
                                    primaryColor={homePrimary}
                                    secondaryColor={homeSecondary}
                                    size={24}
                                  />
                                  <div className="min-w-0 leading-tight">
                                    <div
                                      className={`text-[14px] font-semibold truncate ${
                                        homeLeads ? 'text-[#F4F7FB]' : 'text-[#A7B6CC]'
                                      }`}
                                    >
                                      {game.home.name}
                                    </div>
                                    <div className="text-[12px] font-mono text-[#8093B0] tabular-nums">
                                      {game.home.record}
                                    </div>
                                  </div>
                                </div>
                                {renderScoreCell(homeScore, homeLeads)}
                              </div>
                            </div>

                            <div className="px-3 py-2 bg-[#0A1221] border-t border-[#1C2A44] flex items-center justify-between text-[12px]">
                              {game.status === 'FINAL' ? (
                                <span className="font-mono font-semibold text-[#D8E2F0]">
                                  {game.liveNote || 'Final'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#22C55E] tabular-nums">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" aria-hidden="true" />
                                  <span>Live · Locked · {game.liveNote}</span>
                                </span>
                              )}

                              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#38BDF8]">
                                <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{exposedCount} revealed</span>
                              </span>
                            </div>
                          </button>
                        );
                      }

                      return (
                        <article key={game.id} className={cardClasses}>
                          <div className="px-3 py-3">
                            <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,66px)] sm:grid-cols-[minmax(0,1fr)_repeat(3,88px)] gap-1.5 sm:gap-2 items-center">
                              <button
                                type="button"
                                onClick={() => onOpenExposure(game)}
                                aria-label={`View anonymized splits for ${game.away.name} at ${game.home.name}`}
                                className="flex items-center gap-2 min-w-0 pr-1 py-1 -ml-1 pl-1 rounded-lg hover:bg-white/[0.04] text-left transition-[background-color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E]"
                              >
                                <TeamSportIcon
                                  league={game.league}
                                  teamName={game.away.fullName}
                                  primaryColor={awayPrimary}
                                  secondaryColor={awaySecondary}
                                  size={24}
                                />
                                <div className="min-w-0 leading-tight">
                                  <div className="text-[14px] font-semibold truncate text-[#F4F7FB]">
                                    {game.away.name}
                                  </div>
                                  <div className="text-[12px] font-mono text-[#8093B0] tabular-nums">
                                    {game.away.record}
                                  </div>
                                </div>
                              </button>

                              {renderOddsPill(
                                'SPREAD',
                                'AWAY',
                                formatSpread(game.odds.spread.awayLine),
                                game.odds.spread.awayOdds
                              )}
                              {renderOddsPill(
                                'MONEYLINE',
                                'AWAY',
                                null,
                                game.odds.moneyline.awayOdds
                              )}
                              {renderOddsPill(
                                'TOTAL',
                                'OVER',
                                `O ${game.odds.total.line}`,
                                game.odds.total.overOdds
                              )}
                            </div>

                            <div className="my-2 flex items-center gap-2">
                              <span className="w-6 text-center font-mono text-[11px] font-semibold text-[#6B7E9E] leading-none shrink-0">
                                @
                              </span>
                              <div className="h-px flex-1 bg-[#1C2A44]" />
                            </div>

                            <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,66px)] sm:grid-cols-[minmax(0,1fr)_repeat(3,88px)] gap-1.5 sm:gap-2 items-center">
                              <button
                                type="button"
                                onClick={() => onOpenExposure(game)}
                                aria-label={`View anonymized splits for ${game.away.name} at ${game.home.name}`}
                                className="flex items-center gap-2 min-w-0 pr-1 py-1 -ml-1 pl-1 rounded-lg hover:bg-white/[0.04] text-left transition-[background-color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E]"
                              >
                                <TeamSportIcon
                                  league={game.league}
                                  teamName={game.home.fullName}
                                  primaryColor={homePrimary}
                                  secondaryColor={homeSecondary}
                                  size={24}
                                />
                                <div className="min-w-0 leading-tight">
                                  <div className="text-[14px] font-semibold truncate text-[#F4F7FB]">
                                    {game.home.name}
                                  </div>
                                  <div className="text-[12px] font-mono text-[#8093B0] tabular-nums">
                                    {game.home.record}
                                  </div>
                                </div>
                              </button>

                              {renderOddsPill(
                                'SPREAD',
                                'HOME',
                                formatSpread(game.odds.spread.homeLine),
                                game.odds.spread.homeOdds
                              )}
                              {renderOddsPill(
                                'MONEYLINE',
                                'HOME',
                                null,
                                game.odds.moneyline.homeOdds
                              )}
                              {renderOddsPill(
                                'TOTAL',
                                'UNDER',
                                `U ${game.odds.total.line}`,
                                game.odds.total.underOdds
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenExposure(game)}
                            aria-label={`Open anonymized betting splits for ${game.away.name} at ${game.home.name}`}
                            className="w-full px-3 py-2 bg-[#0A1221] hover:bg-[#132038] border-t border-[#1C2A44] space-y-1.5 text-left transition-[background-color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DFB94E]"
                          >
                            <div className="flex items-center justify-between gap-2 text-[12px]">
                              <span className="font-mono text-[#A7B6CC] tabular-nums shrink-0">
                                {game.startTimeLabel}
                              </span>
                              {openGameHeatByGame[game.id] &&
                              openGameHeatByGame[game.id].totalChips > 0 ? (
                                <span
                                  className="font-mono text-[#A7B6CC] tabular-nums truncate"
                                  title="Anonymous spread flow (no usernames)"
                                >
                                  <span className="text-[#38BDF8] font-semibold">
                                    {openGameHeatByGame[game.id].spreadSplitPct}%
                                  </span>{' '}
                                  {game.away.abbr} · {formatCompactFlow(openGameHeatByGame[game.id].totalChips)} flow
                                </span>
                              ) : (
                                <span className="font-mono text-[#8093B0] truncate">
                                  No action yet
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center gap-1 font-mono font-semibold shrink-0 ${
                                  hasUserWager ? 'text-[#DFB94E]' : 'text-[#38BDF8]'
                                }`}
                              >
                                <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{hasUserWager ? 'Action · Splits' : 'Splits'}</span>
                              </span>
                            </div>
                            {openGameHeatByGame[game.id] &&
                              openGameHeatByGame[game.id].totalChips > 0 && (
                              <div className="h-1 w-full rounded-full overflow-hidden flex bg-[#070B14]">
                                <div
                                  className="h-full bg-[#38BDF8]/90 transition-[width] duration-[220ms] ease-snappy"
                                  style={{
                                    width: `${openGameHeatByGame[game.id].spreadSplitPct}%`,
                                  }}
                                />
                                <div
                                  className="h-full bg-[#DFB94E]/85 transition-[width] duration-[220ms] ease-snappy"
                                  style={{
                                    width: `${Math.max(
                                      0,
                                      100 - openGameHeatByGame[game.id].spreadSplitPct
                                    )}%`,
                                  }}
                                />
                              </div>
                            )}
                          </button>
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
