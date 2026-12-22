import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, X } from 'lucide-react';
import {
  computeGameExposure,
  formatAmericanOdds,
  formatChips,
  formatCompactFlow,
  getMarketLabel,
} from '../engine/bettingEngine';
import {
  Game,
  MarketExposureSummary,
  MarketType,
  OpenGameHeatSummary,
  PlacedPick,
} from '../types/wager';
import { getTeamColors } from '../utils/teamColors';
import { TeamSportIcon } from './TeamSportIcon';

interface FieldExposureSheetProps {
  game: Game | null;
  allExposedPicks: PlacedPick[];
  revealedExposures?: MarketExposureSummary[];
  revealedLoading?: boolean;
  userPicks?: PlacedPick[];
  openGameHeatByGame: Record<string, OpenGameHeatSummary>;
  onClose: () => void;
}

const MARKET_FILTERS: Array<MarketType | 'ALL'> = [
  'ALL',
  'SPREAD',
  'TOTAL',
  'MONEYLINE',
];

export const FieldExposureSheet: React.FC<FieldExposureSheetProps> = ({
  game,
  allExposedPicks,
  revealedExposures,
  revealedLoading = false,
  userPicks = [],
  openGameHeatByGame,
  onClose,
}) => {
  const [shouldRender, setShouldRender] = useState(Boolean(game));
  const [isVisible, setIsVisible] = useState(false);
  const [marketFilter, setMarketFilter] = useState<MarketType | 'ALL'>('ALL');
  const snapshotGameRef = useRef<Game | null>(game);

  if (game) {
    snapshotGameRef.current = game;
  }

  useEffect(() => {
    setMarketFilter('ALL');
  }, [game?.id]);

  useEffect(() => {
    let raf1: number | undefined;
    let raf2: number | undefined;
    let closeTimer: number | undefined;

    if (game) {
      setShouldRender(true);
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else {
      setIsVisible(false);
      closeTimer = window.setTimeout(() => {
        setShouldRender(false);
      }, 260);
    }

    return () => {
      if (raf1 !== undefined) window.cancelAnimationFrame(raf1);
      if (raf2 !== undefined) window.cancelAnimationFrame(raf2);
      if (closeTimer !== undefined) window.clearTimeout(closeTimer);
    };
  }, [game]);

  useEffect(() => {
    if (!shouldRender) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [shouldRender, onClose]);

  const displayedGame = game ?? snapshotGameRef.current;
  const isOpenGame = displayedGame?.status === 'UPCOMING';

  const exposures = useMemo(
    () =>
      displayedGame && displayedGame.status !== 'UPCOMING'
        ? revealedExposures && revealedExposures.length > 0
          ? revealedExposures
          : computeGameExposure(displayedGame, allExposedPicks)
        : [],
    [displayedGame, allExposedPicks, revealedExposures]
  );

  const openHeat = displayedGame ? openGameHeatByGame[displayedGame.id] : undefined;

  const userPicksOnGame = useMemo(
    () =>
      displayedGame
        ? userPicks.filter((p) => p.gameId === displayedGame.id)
        : [],
    [displayedGame, userPicks]
  );

  const gamePicks = useMemo(() => {
    if (!displayedGame || isOpenGame) return [];
    const list = allExposedPicks.filter((p) => p.gameId === displayedGame.id);
    const filtered =
      marketFilter === 'ALL' ? list : list.filter((p) => p.market === marketFilter);
    return filtered.sort((a, b) => b.stake - a.stake);
  }, [displayedGame, isOpenGame, allExposedPicks, marketFilter]);

  const totalHandle = useMemo(
    () =>
      displayedGame
        ? isOpenGame
          ? openHeat?.totalChips ?? 0
          : allExposedPicks
              .filter((p) => p.gameId === displayedGame.id)
              .reduce((sum, p) => sum + p.stake, 0)
        : 0,
    [displayedGame, isOpenGame, openHeat, allExposedPicks]
  );

  const totalEntries = useMemo(
    () =>
      displayedGame
        ? isOpenGame
          ? openHeat?.totalBets ?? 0
          : allExposedPicks.filter((p) => p.gameId === displayedGame.id).length
        : 0,
    [displayedGame, isOpenGame, openHeat, allExposedPicks]
  );

  if (!shouldRender || !displayedGame) return null;

  const [awayP, awayS] = getTeamColors(
    displayedGame.league,
    displayedGame.away.fullName,
    displayedGame.away.abbr
  );
  const [homeP, homeS] = getTeamColors(
    displayedGame.league,
    displayedGame.home.fullName,
    displayedGame.home.abbr
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center transition-[opacity,background-color] duration-[220ms] ease-out ${
        isVisible
          ? 'bg-black/80 opacity-100 pointer-events-auto'
          : 'bg-black/0 opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Betting splits for ${displayedGame.away.name} at ${displayedGame.home.name}`}
      onClick={onClose}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[460px] max-h-[86vh] bg-[#141519] border-t border-x border-[#272932] rounded-t-xl flex flex-col transition-transform duration-[260ms] ease-spring will-change-transform ${
          isVisible ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        {/* Subtle Bottom-Sheet Drag Handle */}
        <div className="pt-2.5 pb-0.5 flex justify-center shrink-0">
          <div className="w-9 h-1 rounded-full bg-[#353845]" aria-hidden="true" />
        </div>
        {/* Header */}
        <header className="px-4 py-3 border-b border-[#272932] flex items-start justify-between gap-2 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#F5F6F8]">
                <TeamSportIcon league={displayedGame.league} teamName={displayedGame.away.fullName} abbr={displayedGame.away.abbr} primaryColor={awayP} secondaryColor={awayS} size={20} />
                <span>{displayedGame.away.name}</span>
                {!isOpenGame && (
                  <span className="font-broadcast text-[18px] tabular-nums">
                    {displayedGame.score?.away ?? '--'}
                  </span>
                )}
              </span>
              <span className="text-[#6E727D] text-[12px]">@</span>
              <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#F5F6F8]">
                <TeamSportIcon league={displayedGame.league} teamName={displayedGame.home.fullName} abbr={displayedGame.home.abbr} primaryColor={homeP} secondaryColor={homeS} size={20} />
                <span>{displayedGame.home.name}</span>
                {!isOpenGame && (
                  <span className="font-broadcast text-[18px] tabular-nums">
                    {displayedGame.score?.home ?? '--'}
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] tabular-nums flex-wrap text-[#9A9EA8]">
              {isOpenGame ? (
                <span className="font-semibold text-[#E5C158]">Anonymized splits</span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-[#22C55E]">
                  {displayedGame.status === 'LIVE' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-live-beacon" aria-hidden="true" />
                  )}
                  <span>{displayedGame.status === 'FINAL' ? 'Final reveal' : 'Tip-off reveal'}</span>
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span>{displayedGame.liveNote || displayedGame.startTimeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3 h-3" aria-hidden="true" />
                {isOpenGame ? `${totalEntries} anon` : `${totalEntries} revealed`} · {formatChips(totalHandle)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close splits drawer"
            className="h-8 w-8 -mr-1 rounded-md flex items-center justify-center text-[#9A9EA8] hover:text-[#F5F6F8] hover:bg-[#1C1E24] transition-[color,background-color] duration-150 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 pb-[calc(20px+env(safe-area-inset-bottom,0px))] divide-y divide-[#272932]">
          {!isOpenGame && revealedLoading && (
            <div className="py-8 text-center text-[12px] text-[#9A9EA8]">
              Loading field exposure and revealed picks...
            </div>
          )}

          {isOpenGame ? (
            <>
              <div>
                <div className="px-4 py-2 bg-[#0B0C0E] border-b border-[#272932] text-[11px] font-semibold text-[#9A9EA8]">
                  All 3 markets · Anonymized flow
                </div>
                <div className="divide-y divide-[#272932]">
                  {(openHeat?.markets ?? []).map((mkt) => {
                    const [left, right] = mkt.sides;
                    return (
                      <div key={mkt.market} className="px-4 py-3 space-y-2">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-semibold text-[#F5F6F8]">{mkt.title}</span>
                          <span className="text-[11px] text-[#9A9EA8] tabular-nums">
                            {mkt.betsCount} anon · {formatCompactFlow(mkt.totalChips)} chips
                          </span>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden flex bg-[#0B0C0E]">
                          <div
                            className="h-full bg-[#8E94A0] transition-[width] duration-200 ease-snappy"
                            style={{ width: `${left.pct}%` }}
                          />
                          <div
                            className="h-full bg-[#D4AF37] transition-[width] duration-200 ease-snappy"
                            style={{ width: `${right.pct}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                          <div className="min-w-0">
                            <div className="font-semibold text-[#F5F6F8] truncate">
                              {left.pct}% {left.label}
                            </div>
                            <div className="text-[#9A9EA8]">{formatChips(left.chips)} chips</div>
                          </div>
                          <div className="min-w-0 text-right">
                            <div className="font-semibold text-[#E5C158] truncate">
                              {right.pct}% {right.label}
                            </div>
                            <div className="text-[#9A9EA8]">{formatChips(right.chips)} chips</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {userPicksOnGame.length > 0 && (
                <div>
                  <div className="px-4 py-2 bg-[#0B0C0E] border-b border-[#272932] text-[11px] font-semibold text-[#E5C158]">
                    Your final action
                  </div>
                  <div className="divide-y divide-[#272932]">
                    {userPicksOnGame.map((pick) => (
                      <div
                        key={pick.id}
                        className="px-4 py-2.5 bg-[#D4AF37]/[0.08] flex items-center justify-between gap-2 text-[12px] tabular-nums"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#F5F6F8] truncate">
                            {pick.selectionLabel}
                          </div>
                          <div className="text-[11px] text-[#9A9EA8]">
                            {getMarketLabel(pick.market)} · Hidden from opponents
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-[#E5C158]">{formatChips(pick.stake)}</div>
                          <div className="text-[11px] text-[#9A9EA8]">
                            {formatAmericanOdds(pick.odds)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="px-4 py-3 bg-[#0B0C0E] text-[11px] text-[#9A9EA8] leading-relaxed">
                Opponent identities and individual tickets stay hidden until tip-off. Splits above aggregate anonymized order flow across Spread, Total, and Moneyline.
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="px-4 py-2 bg-[#0B0C0E] border-b border-[#272932] text-[11px] font-semibold text-[#9A9EA8]">
                  Field exposure split
                </div>
                <div className="divide-y divide-[#272932]">
                  {exposures.map((market) => {
                    const [left, right] = market.sides;
                    return (
                      <div key={market.market} className="px-4 py-3 space-y-2">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-semibold text-[#F5F6F8]">{market.title}</span>
                          <span className="text-[11px] text-[#9A9EA8] tabular-nums">
                            {market.totalEntries} bets · {formatChips(market.totalChips)}
                          </span>
                        </div>

                        {market.totalEntries === 0 ? (
                          <div className="text-[11px] text-[#6E727D]">
                            No wagers placed on this market.
                          </div>
                        ) : (
                          <>
                            <div className="h-1.5 w-full overflow-hidden flex bg-[#0B0C0E]">
                              <div
                                className="h-full bg-[#8E94A0] transition-[width] duration-200 ease-snappy"
                                style={{ width: `${left.chipPct}%` }}
                              />
                              <div
                                className="h-full bg-[#D4AF37] transition-[width] duration-200 ease-snappy"
                                style={{ width: `${right.chipPct}%` }}
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                              <div className="min-w-0">
                                <div className="font-semibold text-[#F5F6F8] truncate">
                                  {left.entryPct}% {left.label}
                                </div>
                                <div className="text-[#9A9EA8]">
                                  {formatChips(left.chips)} ({left.entries})
                                </div>
                              </div>
                              <div className="min-w-0 text-right">
                                <div className="font-semibold text-[#E5C158] truncate">
                                  {right.entryPct}% {right.label}
                                </div>
                                <div className="text-[#9A9EA8]">
                                  {formatChips(right.chips)} ({right.entries})
                                </div>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Revealed Picks Table */}
              <div>
                <div className="px-4 bg-[#0B0C0E] border-b border-[#272932] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#9A9EA8]">Revealed picks</span>
                  <div
                    role="tablist"
                    aria-label="Filter revealed picks by market"
                    className="inline-flex items-stretch gap-1"
                  >
                    {MARKET_FILTERS.map((mf) => {
                      const active = marketFilter === mf;
                      return (
                        <button
                          key={mf}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setMarketFilter(mf)}
                          className={`h-8 px-2 text-[11px] font-semibold border-b-2 transition-[color,border-color] duration-150 ${
                            active
                              ? 'border-[#D4AF37] text-[#F5F6F8]'
                              : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
                          }`}
                        >
                          {mf === 'ALL'
                            ? 'All'
                            : mf === 'MONEYLINE'
                            ? 'Money'
                            : mf.slice(0, 1) + mf.slice(1).toLowerCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse tabular-nums">
                    <thead>
                      <tr className="bg-[#101114] border-b border-[#272932] text-[11px] text-[#9A9EA8]">
                        <th className="py-2 px-3 font-semibold">Player</th>
                        <th className="py-2 px-2 font-semibold">Side</th>
                        <th className="py-2 px-2 font-semibold text-right">Odds</th>
                        <th className="py-2 px-3 font-semibold text-right">Chips</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#272932] text-[12px]">
                      {gamePicks.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-[#6E727D]">
                            No picks in this market.
                          </td>
                        </tr>
                      ) : (
                        gamePicks.map((pick) => {
                          const isYou = pick.playerId === 'USER';
                          return (
                            <tr
                              key={pick.id}
                              className={isYou ? 'bg-[#D4AF37]/[0.1]' : ''}
                            >
                              <td className="py-2 px-3 font-medium text-[#F5F6F8]">
                                <div className="flex items-center gap-1 max-w-[116px]">
                                  <span className="truncate">{pick.playerHandle}</span>
                                  {isYou && (
                                    <span className="text-[10px] font-bold text-[#E5C158] shrink-0">
                                      You
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2 px-2">
                                <div className="text-[#F5F6F8] leading-tight truncate max-w-[130px]">
                                  {pick.selectionLabel}
                                </div>
                                <div className="text-[10px] text-[#9A9EA8]">
                                  {getMarketLabel(pick.market)}
                                </div>
                              </td>
                              <td className="py-2 px-2 text-right text-[#9A9EA8] whitespace-nowrap">
                                {formatAmericanOdds(pick.odds)}
                              </td>
                              <td className="py-2 px-3 text-right font-bold text-[#F5F6F8] whitespace-nowrap">
                                {formatChips(pick.stake)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
