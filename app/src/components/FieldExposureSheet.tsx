import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Flame, Lock, ShieldCheck, X } from 'lucide-react';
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
      }, 230);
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
      className={`fixed inset-0 z-50 flex items-end lg:items-stretch justify-center lg:justify-end transition-[opacity,background-color] duration-[220ms] ease-snappy ${
        isVisible
          ? 'bg-[#04070E]/80 backdrop-blur-[3px] opacity-100 pointer-events-auto'
          : 'bg-black/0 opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Betting splits for ${displayedGame.away.name} at ${displayedGame.home.name}`}
      onClick={onClose}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[430px] lg:max-w-[460px] max-h-[88vh] lg:max-h-none lg:h-full bg-[#111B2E] border-t border-x lg:border-t-0 lg:border-r-0 lg:border-l border-[#2A3E63] rounded-t-3xl lg:rounded-none shadow-[0_-18px_48px_rgba(0,0,0,0.72)] flex flex-col transform transition-[transform] duration-[220ms] ease-snappy ${
          isVisible
            ? 'translate-y-0 lg:translate-x-0'
            : 'translate-y-full lg:translate-y-0 lg:translate-x-full'
        }`}
      >
        {/* Drag Handle Pill (Mobile only) */}
        <div className="pt-3 pb-1 flex justify-center shrink-0 lg:hidden">
          <div className="w-10 h-1 rounded-full bg-[#3A4F75]" aria-hidden="true" />
        </div>

        {/* Header */}
        <header className="px-4 py-3 lg:py-4 border-b border-[#1C2A44] flex items-start justify-between gap-2 shrink-0">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[16px] font-bold tracking-[-0.015em] text-[#F4F7FB]">
                <TeamSportIcon league={displayedGame.league} teamName={displayedGame.away.fullName} primaryColor={awayP} secondaryColor={awayS} size={20} />
                {displayedGame.away.name}
                {!isOpenGame && (
                  <span className="font-mono tabular-nums">{displayedGame.score?.away ?? '--'}</span>
                )}
              </span>
              <span className="text-[#6B7E9E] font-mono text-[12px]">@</span>
              <span className="inline-flex items-center gap-1.5 text-[16px] font-bold tracking-[-0.015em] text-[#F4F7FB]">
                <TeamSportIcon league={displayedGame.league} teamName={displayedGame.home.fullName} primaryColor={homeP} secondaryColor={homeS} size={20} />
                {displayedGame.home.name}
                {!isOpenGame && (
                  <span className="font-mono tabular-nums">{displayedGame.score?.home ?? '--'}</span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[12px] font-mono tabular-nums flex-wrap">
              {isOpenGame ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[#DFB94E]">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Anonymized splits</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-[#22C55E]">
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{displayedGame.status === 'FINAL' ? 'Final reveal' : 'Tip-off reveal'}</span>
                </span>
              )}
              <span className="text-[#314569]" aria-hidden="true">·</span>
              <span className="text-[#D8E2F0]">
                {displayedGame.liveNote || displayedGame.startTimeLabel}
              </span>
              <span className="text-[#314569]" aria-hidden="true">·</span>
              <span className="text-[#A7B6CC] inline-flex items-center gap-1">
                <Lock className="w-3 h-3" aria-hidden="true" />
                {isOpenGame ? `${totalEntries} anon` : `${totalEntries} revealed`} · {formatChips(totalHandle)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close splits drawer"
            className="min-w-[40px] min-h-[40px] -mr-1.5 rounded-xl flex items-center justify-center text-[#A7B6CC] hover:text-white hover:bg-white/[0.08] transition-[color,background-color] duration-150 ease-snappy shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 px-4 py-4 pb-[calc(20px+env(safe-area-inset-bottom,0px))] space-y-5">
          {!isOpenGame && revealedLoading && (
            <div className="py-8 text-center text-[13px] font-mono text-[#A7B6CC]">
              Loading field exposure and revealed picks...
            </div>
          )}

          {isOpenGame ? (
            <>
              {/* Anonymized Betting Splits for All 3 Open Lines */}
              <div className="space-y-3">
                <h3 className="text-[14px] font-bold text-[#F4F7FB]">
                  All 3 lines · Anonymized flow
                </h3>

                <div className="bg-[#09101E] border border-[#1C2A44] rounded-2xl divide-y divide-[#1C2A44]">
                  {(openHeat?.markets ?? []).map((mkt) => {
                    const [left, right] = mkt.sides;
                    return (
                      <div key={mkt.market} className="p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-semibold text-[#F4F7FB]">{mkt.title}</span>
                          <span className="font-mono text-[12px] text-[#A7B6CC] tabular-nums">
                            {mkt.betsCount} anon · {formatCompactFlow(mkt.totalChips)} chips
                          </span>
                        </div>

                        <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#070B14] border border-[#1C2A44]">
                          <div
                            className="h-full bg-[#38BDF8] transition-[width] duration-[220ms] ease-snappy"
                            style={{ width: `${left.pct}%` }}
                          />
                          <div
                            className="h-full bg-[#DFB94E] transition-[width] duration-[220ms] ease-snappy"
                            style={{ width: `${right.pct}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[12px] font-mono tabular-nums">
                          <div className="min-w-0">
                            <div className="font-sans font-semibold text-[#38BDF8] truncate">
                              {left.pct}% {left.label}
                            </div>
                            <div className="text-[#8093B0]">
                              {formatChips(left.chips)} chips
                            </div>
                          </div>

                          <div className="min-w-0 text-right">
                            <div className="font-sans font-semibold text-[#DFB94E] truncate">
                              {right.pct}% {right.label}
                            </div>
                            <div className="text-[#8093B0]">
                              {formatChips(right.chips)} chips
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* User's Own Action on This Matchup */}
              {userPicksOnGame.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-[14px] font-bold text-[#DFB94E]">
                    Your final action
                  </h3>
                  <div className="space-y-2">
                    {userPicksOnGame.map((pick) => (
                      <div
                        key={pick.id}
                        className="px-3.5 py-2.5 rounded-xl bg-[#DFB94E]/10 border border-[#DFB94E]/40 flex items-center justify-between gap-2 text-[13px]"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#F4F7FB] truncate">
                            {pick.selectionLabel}
                          </div>
                          <div className="text-[12px] font-mono text-[#D8E2F0]">
                            {getMarketLabel(pick.market)} · Hidden from opponents
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <div className="font-bold text-[#DFB94E]">
                            {formatChips(pick.stake)}
                          </div>
                          <div className="text-[12px] text-[#D8E2F0]">
                            {formatAmericanOdds(pick.odds)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Strict Anonymity Guardrail Notice */}
              <div className="rounded-xl bg-[#09101E] border border-[#1C2A44] p-3.5 flex items-start gap-2.5 text-[12px] text-[#A7B6CC] leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Opponent identities and individual tickets stay hidden until tip-off. Splits above aggregate anonymized order flow across Spread, Total, and Moneyline.
                </span>
              </div>
            </>
          ) : (
            <>
              {/* Field Exposure % Split Bars (Live / Final) */}
              <div className="space-y-3">
                <h3 className="text-[14px] font-bold text-[#F4F7FB]">
                  Field exposure split
                </h3>

                <div className="bg-[#09101E] border border-[#1C2A44] rounded-2xl divide-y divide-[#1C2A44]">
                  {exposures.map((market) => {
                    const [left, right] = market.sides;
                    return (
                      <div key={market.market} className="p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-semibold text-[#F4F7FB]">{market.title}</span>
                          <span className="font-mono text-[12px] text-[#A7B6CC] tabular-nums">
                            {market.totalEntries} bets · {formatChips(market.totalChips)}
                          </span>
                        </div>

                        {market.totalEntries === 0 ? (
                          <div className="text-[12px] font-mono text-[#8093B0]">
                            No wagers placed on this market.
                          </div>
                        ) : (
                          <>
                            <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#070B14] border border-[#1C2A44]">
                              <div
                                className="h-full bg-[#38BDF8] transition-[width] duration-[220ms] ease-snappy"
                                style={{ width: `${left.chipPct}%` }}
                              />
                              <div
                                className="h-full bg-[#DFB94E] transition-[width] duration-[220ms] ease-snappy"
                                style={{ width: `${right.chipPct}%` }}
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[12px] font-mono tabular-nums">
                              <div className="min-w-0">
                                <div className="font-sans font-semibold text-[#38BDF8] truncate">
                                  {left.entryPct}% {left.label}
                                </div>
                                <div className="text-[#8093B0]">
                                  {formatChips(left.chips)} ({left.entries})
                                </div>
                              </div>

                              <div className="min-w-0 text-right">
                                <div className="font-sans font-semibold text-[#DFB94E] truncate">
                                  {right.entryPct}% {right.label}
                                </div>
                                <div className="text-[#8093B0]">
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

              {/* Exposed Picks Table */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-bold text-[#F4F7FB]">
                    Revealed picks
                  </h3>

                  <div
                    role="tablist"
                    aria-label="Filter revealed picks by market"
                    className="inline-flex items-center gap-0.5 p-0.5 bg-[#09101E] border border-[#1C2A44] rounded-lg"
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
                          className={`px-2.5 py-1 text-[12px] font-semibold rounded-md transition-[background-color,color] duration-150 ease-snappy ${
                            active
                              ? 'bg-[#1C2A44] text-[#F4F7FB]'
                              : 'text-[#8093B0] hover:text-[#D8E2F0]'
                          }`}
                        >
                          {mf === 'ALL'
                            ? 'All'
                            : mf === 'MONEYLINE'
                            ? 'ML'
                            : mf.slice(0, 1) + mf.slice(1).toLowerCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[#09101E] border border-[#1C2A44] rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#070B14] border-b border-[#1C2A44] text-[12px] font-medium text-[#8093B0]">
                        <th className="py-2.5 px-3 font-semibold">Player</th>
                        <th className="py-2.5 px-2 font-semibold">Side</th>
                        <th className="py-2.5 px-2 font-semibold text-right">Odds</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Chips</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C2A44]/80 text-[13px]">
                      {gamePicks.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center font-mono text-[12px] text-[#8093B0]">
                            No picks in this market.
                          </td>
                        </tr>
                      ) : (
                        gamePicks.map((pick) => {
                          const isYou = pick.playerId === 'USER';
                          return (
                            <tr
                              key={pick.id}
                              className={isYou ? 'bg-[#DFB94E]/12' : ''}
                            >
                              <td className="py-2.5 px-3 font-medium text-[#F4F7FB]">
                                <div className="flex items-center gap-1 max-w-[116px]">
                                  <span className="truncate">{pick.playerHandle}</span>
                                  {isYou && (
                                    <span className="text-[11px] font-mono text-[#DFB94E] shrink-0">
                                      (You)
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-2">
                                <div className="text-[#F4F7FB] leading-tight truncate max-w-[130px]">
                                  {pick.selectionLabel}
                                </div>
                                <div className="text-[11px] font-mono text-[#8093B0]">
                                  {getMarketLabel(pick.market)}
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#7DD3FC] whitespace-nowrap">
                                {formatAmericanOdds(pick.odds)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-[#F4F7FB] whitespace-nowrap">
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
