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
    <section aria-label="Tournament Slate" className="space-y-3">
      {/* Swipeable League-Grouped Board */}
      <div
        onPointerDown={handleBoardPointerDown}
        onPointerUp={handleBoardPointerUp}
        onPointerCancel={handleBoardPointerCancel}
        onClickCapture={handleBoardClickCapture}
        className="touch-pan-y select-none"
      >
        {groupedSections.length === 0 ? (
          <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-200">
              No games visible with current league filters.
            </p>
            <button
              type="button"
              onClick={() => setSelectedLeague('ALL')}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-[#D4AF37] text-[#0A1120] hover:bg-[#E5C158] transition-colors"
            >
              Show All Leagues
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedSections.map((section) => {
              const allStartedOrFinal = section.games.every(
                (g) => g.status !== 'UPCOMING'
              );

              return (
                <div key={section.league} className="space-y-2">
                  {/* League Header Row */}
                  <div className="grid grid-cols-[minmax(115px,1fr)_repeat(3,68px)] gap-1 items-center px-2.5 pt-1">
                    <div className="font-display text-sm font-bold tracking-wider text-[#38BDF8] uppercase">
                      {section.league}
                    </div>
                    {allStartedOrFinal ? (
                      <>
                        <div className="col-span-2" />
                        <div className="text-[10px] font-mono font-semibold tracking-wider text-slate-400 text-center uppercase">
                          SCORE
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-[10px] font-mono font-semibold tracking-wider text-slate-400 text-center uppercase">
                          SPREAD
                        </div>
                        <div className="text-[10px] font-mono font-semibold tracking-wider text-slate-400 text-center uppercase">
                          ML
                        </div>
                        <div className="text-[10px] font-mono font-semibold tracking-wider text-slate-400 text-center uppercase">
                          TOTAL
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
                                ? 'Locked — anti-hedging rule'
                                : !marketOpen
                                ? 'Line unavailable or stale'
                                : undefined
                            }
                            className={`relative w-full min-h-[44px] h-11 px-1 rounded-lg border text-center transition-colors flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                              isSelected
                                ? 'bg-[#D4AF37] border-[#E5C158] text-[#0A1120] font-bold active:scale-[0.97]'
                                : won
                                ? 'bg-[#22C55E]/15 border-[#22C55E]/55 text-[#22C55E]'
                                : isThisPlacedSide
                                ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#38BDF8] cursor-not-allowed'
                                : isHedgeBlocked
                                ? 'bg-[#080E1B] border-[#192338] text-slate-600 cursor-not-allowed'
                                : isLockedGame || !marketOpen
                                ? 'bg-[#0A1120] border-[#18253E] text-slate-500 cursor-not-allowed'
                                : 'bg-[#0D1628] border-[#1E2E4A] text-white hover:border-[#D4AF37]/60 hover:bg-[#16233A] active:scale-[0.97]'
                            }`}
                          >
                            {isHedgeBlocked ? (
                              <span className="flex flex-col items-center justify-center leading-none gap-0.5">
                                <Lock className="w-3 h-3 text-rose-400/80" aria-hidden="true" />
                                <span className="text-[9px] font-mono text-slate-500">Locked</span>
                              </span>
                            ) : !marketOpen && !isThisPlacedSide ? (
                              <span className="font-mono text-[11px] font-semibold text-slate-600 leading-none">
                                --
                              </span>
                            ) : topLine === null ? (
                              <span
                                className={`font-mono text-xs font-bold tabular-nums leading-none ${
                                  isSelected
                                    ? 'text-[#0A1120]'
                                    : won
                                    ? 'text-[#22C55E]'
                                    : isThisPlacedSide
                                    ? 'text-[#38BDF8]'
                                    : 'text-white'
                                }`}
                              >
                                {formatAmericanOdds(odds)}
                              </span>
                            ) : (
                              <>
                                <span
                                  className={`font-mono text-[11px] font-bold tabular-nums leading-tight ${
                                    isSelected
                                      ? 'text-[#0A1120]'
                                      : won
                                      ? 'text-[#22C55E]'
                                      : isThisPlacedSide
                                      ? 'text-[#38BDF8]'
                                      : 'text-white'
                                  }`}
                                >
                                  {topLine}
                                </span>
                                <span
                                  className={`font-mono text-[10px] font-medium tabular-nums leading-tight mt-0.5 ${
                                    isSelected
                                      ? 'text-[#0A1120]/85 font-semibold'
                                      : won
                                      ? 'text-[#22C55E]/90'
                                      : isThisPlacedSide
                                      ? 'text-[#38BDF8]/85'
                                      : 'text-sky-300/75'
                                  }`}
                                >
                                  {formatAmericanOdds(odds)}
                                </span>
                              </>
                            )}

                            {isThisPlacedSide && placedOnMarket && (
                              <span
                                className={`absolute -top-1.5 right-1 px-1 rounded text-[9px] font-mono font-bold leading-tight tabular-nums ${
                                  isSelected
                                    ? 'bg-[#0A1120] text-[#D4AF37]'
                                    : 'bg-[#38BDF8] text-[#0A1120]'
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
                          className={`w-[68px] h-11 rounded-lg border flex items-center justify-center font-mono text-lg font-extrabold tabular-nums shrink-0 ${
                            isLeading
                              ? 'bg-[#0A1120] border-[#2B3F66] text-white'
                              : 'bg-[#0A1120] border-[#1E2E4A] text-slate-400'
                          }`}
                        >
                          {typeof scoreVal === 'number' ? scoreVal : '--'}
                        </div>
                      );

                      const cardClasses = `bg-[#131E33] rounded-xl overflow-hidden transition-colors w-full text-left ${
                        hasUserWager
                          ? 'border-2 border-[#D4AF37] shadow-[0_0_16px_rgba(212,175,55,0.2)]'
                          : 'border border-[#1E2E4A]'
                      }`;

                      if (isLockedGame) {
                        return (
                          <button
                            key={game.id}
                            type="button"
                            onClick={() => onOpenExposure(game)}
                            className={`${cardClasses} hover:border-[#38BDF8]/70 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]`}
                          >
                            <div className="px-2.5 py-2.5">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <TeamSportIcon
                                    league={game.league}
                                    teamName={game.away.fullName}
                                    primaryColor={awayPrimary}
                                    secondaryColor={awaySecondary}
                                    size={24}
                                  />
                                  <div className="min-w-0 leading-tight">
                                    <div
                                      className={`text-[13px] font-semibold truncate ${
                                        awayLeads ? 'text-white' : 'text-slate-300'
                                      }`}
                                    >
                                      {game.away.name}
                                    </div>
                                    <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                                      {game.away.record}
                                    </div>
                                  </div>
                                </div>
                                {renderScoreCell(awayScore, awayLeads)}
                              </div>

                              <div className="my-1.5 flex items-center gap-1.5">
                                <span className="w-6 text-center font-mono text-[10px] font-semibold text-slate-500 leading-none shrink-0">
                                  @
                                </span>
                                <div className="h-px flex-1 bg-[#1E2E4A]/90" />
                              </div>

                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <TeamSportIcon
                                    league={game.league}
                                    teamName={game.home.fullName}
                                    primaryColor={homePrimary}
                                    secondaryColor={homeSecondary}
                                    size={24}
                                  />
                                  <div className="min-w-0 leading-tight">
                                    <div
                                      className={`text-[13px] font-semibold truncate ${
                                        homeLeads ? 'text-white' : 'text-slate-300'
                                      }`}
                                    >
                                      {game.home.name}
                                    </div>
                                    <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                                      {game.home.record}
                                    </div>
                                  </div>
                                </div>
                                {renderScoreCell(homeScore, homeLeads)}
                              </div>
                            </div>

                            <div className="px-2.5 py-1.5 bg-[#0F182A] border-t border-[#1E2E4A]/80 flex items-center justify-between text-[11px]">
                              {game.status === 'FINAL' ? (
                                <span className="font-mono font-bold text-slate-300 uppercase tracking-wide">
                                  {game.liveNote || 'FINAL'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#22C55E] tabular-nums">
                                  <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
                                  <span>LIVE / LOCKED · {game.liveNote}</span>
                                </span>
                              )}

                              <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#38BDF8]">
                                <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{exposedCount} Reveal</span>
                              </span>
                            </div>
                          </button>
                        );
                      }

                      return (
                        <article key={game.id} className={cardClasses}>
                          <div className="px-2.5 py-2.5">
                            <div className="grid grid-cols-[minmax(115px,1fr)_repeat(3,68px)] gap-1 items-center">
                              <button
                                type="button"
                                onClick={() => onOpenExposure(game)}
                                aria-label={`View anonymized splits for ${game.away.name} at ${game.home.name}`}
                                className="flex items-center gap-2 min-w-0 pr-1 py-1 -ml-1 pl-1 rounded-lg hover:bg-white/[0.05] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                              >
                                <TeamSportIcon
                                  league={game.league}
                                  teamName={game.away.fullName}
                                  primaryColor={awayPrimary}
                                  secondaryColor={awaySecondary}
                                  size={24}
                                />
                                <div className="min-w-0 leading-tight">
                                  <div className="text-[13px] font-semibold truncate text-white">
                                    {game.away.name}
                                  </div>
                                  <div className="text-[10px] font-mono text-slate-400 tabular-nums">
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

                            <div className="my-1.5 flex items-center gap-1.5">
                              <span className="w-6 text-center font-mono text-[10px] font-semibold text-slate-500 leading-none shrink-0">
                                @
                              </span>
                              <div className="h-px flex-1 bg-[#1E2E4A]/90" />
                            </div>

                            <div className="grid grid-cols-[minmax(115px,1fr)_repeat(3,68px)] gap-1 items-center">
                              <button
                                type="button"
                                onClick={() => onOpenExposure(game)}
                                aria-label={`View anonymized splits for ${game.away.name} at ${game.home.name}`}
                                className="flex items-center gap-2 min-w-0 pr-1 py-1 -ml-1 pl-1 rounded-lg hover:bg-white/[0.05] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                              >
                                <TeamSportIcon
                                  league={game.league}
                                  teamName={game.home.fullName}
                                  primaryColor={homePrimary}
                                  secondaryColor={homeSecondary}
                                  size={24}
                                />
                                <div className="min-w-0 leading-tight">
                                  <div className="text-[13px] font-semibold truncate text-white">
                                    {game.home.name}
                                  </div>
                                  <div className="text-[10px] font-mono text-slate-400 tabular-nums">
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
                            className="w-full px-2.5 py-1.5 bg-[#0F182A] hover:bg-[#162238] border-t border-[#1E2E4A]/80 space-y-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px]">
                              <span className="font-mono text-slate-400 tabular-nums shrink-0">
                                {game.startTimeLabel}
                              </span>
                              {openGameHeatByGame[game.id] &&
                              openGameHeatByGame[game.id].totalChips > 0 ? (
                                <span
                                  className="font-mono text-slate-400 tabular-nums truncate"
                                  title="Anonymous spread flow (no usernames)"
                                >
                                  <span className="text-[#38BDF8] font-semibold">
                                    {openGameHeatByGame[game.id].spreadSplitPct}%
                                  </span>{' '}
                                  {game.away.abbr} · {formatCompactFlow(openGameHeatByGame[game.id].totalChips)} flow
                                </span>
                              ) : (
                                <span className="font-mono text-slate-500 truncate">
                                  No action yet
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center gap-0.5 font-mono font-semibold shrink-0 ${
                                  hasUserWager ? 'text-[#D4AF37]' : 'text-[#38BDF8]'
                                }`}
                              >
                                <BarChart3 className="w-3 h-3" aria-hidden="true" />
                                <span>{hasUserWager ? 'Action · Splits' : 'Splits'}</span>
                              </span>
                            </div>
                            {openGameHeatByGame[game.id] &&
                              openGameHeatByGame[game.id].totalChips > 0 && (
                              <div className="h-1 w-full rounded-full overflow-hidden flex bg-[#0A1120]">
                                <div
                                  className="h-full bg-[#38BDF8]/85 transition-all duration-300"
                                  style={{
                                    width: `${openGameHeatByGame[game.id].spreadSplitPct}%`,
                                  }}
                                />
                                <div
                                  className="h-full bg-[#D4AF37]/80 transition-all duration-300"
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
