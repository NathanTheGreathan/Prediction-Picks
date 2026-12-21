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
      }, 290);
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
      className={`fixed inset-0 z-50 flex items-end justify-center transition-opacity duration-300 ease-out ${
        isVisible
          ? 'bg-black/75 backdrop-blur-[2px] opacity-100 pointer-events-auto'
          : 'bg-black/0 opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Betting splits for ${displayedGame.away.name} at ${displayedGame.home.name}`}
      onClick={onClose}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[430px] max-h-[88vh] bg-[#131E33] border-t border-x border-[#243656] rounded-t-3xl shadow-[0_-16px_44px_rgba(0,0,0,0.65)] flex flex-col transform transition-transform duration-300 ease-out ${
          isVisible ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        {/* Drag Handle Pill */}
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-500/75" aria-hidden="true" />
        </div>

        {/* Header */}
        <header className="px-4 py-2.5 border-b border-[#1E2E4A] flex items-start justify-between gap-2 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums">
              {isOpenGame ? (
                <>
                  <Flame className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <span className="font-bold text-[#D4AF37]">ANONYMIZED SPLITS</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                  <span className="font-bold text-[#22C55E]">
                    {displayedGame.status === 'FINAL' ? 'FINAL REVEAL' : 'TIP-OFF REVEAL'}
                  </span>
                </>
              )}
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-300">
                {displayedGame.liveNote || displayedGame.startTimeLabel}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-display text-base font-bold text-white">
                <TeamSportIcon league={displayedGame.league} teamName={displayedGame.away.fullName} primaryColor={awayP} secondaryColor={awayS} size={18} />
                {displayedGame.away.name}
                {!isOpenGame && ` ${displayedGame.score?.away ?? '--'}`}
              </span>
              <span className="text-slate-500 font-mono text-xs">@</span>
              <span className="inline-flex items-center gap-1.5 font-display text-base font-bold text-white">
                <TeamSportIcon league={displayedGame.league} teamName={displayedGame.home.fullName} primaryColor={homeP} secondaryColor={homeS} size={18} />
                {displayedGame.home.name}
                {!isOpenGame && ` ${displayedGame.score?.home ?? '--'}`}
              </span>
            </div>

            <div className="text-[11px] font-mono text-slate-400 tabular-nums inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>
                {isOpenGame ? `${totalEntries} anon bets` : `${totalEntries} exposed`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatChips(totalHandle)} chips</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Splits Drawer"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-4 py-3.5 pb-[calc(20px+env(safe-area-inset-bottom,0px))] space-y-4">
          {!isOpenGame && revealedLoading && (
            <div className="py-8 text-center text-xs font-mono text-slate-400">
              Loading field exposure &amp; revealed picks...
            </div>
          )}
          {isOpenGame ? (
            <>
              {/* Anonymized Betting Splits for All 3 Open Lines */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold tracking-wider text-white uppercase">
                  All 3 Lines · Anonymized Flow
                </h3>

                {(openHeat?.markets ?? []).map((mkt) => {
                  const [left, right] = mkt.sides;
                  return (
                    <div
                      key={mkt.market}
                      className="bg-[#0D1628] border border-[#1E2E4A] rounded-xl p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200">{mkt.title}</span>
                        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {mkt.betsCount} anon · {formatCompactFlow(mkt.totalChips)} chips
                        </span>
                      </div>

                      <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#0A1120] border border-[#1E2E4A]">
                        <div
                          className="h-full bg-[#38BDF8] transition-all duration-300"
                          style={{ width: `${left.pct}%` }}
                        />
                        <div
                          className="h-full bg-[#D4AF37] transition-all duration-300"
                          style={{ width: `${right.pct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                        <div className="min-w-0">
                          <div className="font-sans font-semibold text-[#38BDF8] truncate">
                            {left.pct}% {left.label}
                          </div>
                          <div className="text-slate-400">
                            {formatChips(left.chips)} chips
                          </div>
                        </div>

                        <div className="min-w-0 text-right">
                          <div className="font-sans font-semibold text-[#D4AF37] truncate">
                            {right.pct}% {right.label}
                          </div>
                          <div className="text-slate-400">
                            {formatChips(right.chips)} chips
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* User's Own Action on This Matchup (if any) */}
              {userPicksOnGame.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-bold tracking-wider text-[#D4AF37] uppercase">
                    Your Final Action
                  </h3>
                  <div className="space-y-1.5">
                    {userPicksOnGame.map((pick) => (
                      <div
                        key={pick.id}
                        className="px-3 py-2.5 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/40 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">
                            {pick.selectionLabel}
                          </div>
                          <div className="text-[10px] font-mono text-slate-300">
                            {getMarketLabel(pick.market)} · Hidden from opponents
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <div className="font-bold text-[#D4AF37]">
                            {formatChips(pick.stake)}
                          </div>
                          <div className="text-[10px] text-slate-300">
                            {formatAmericanOdds(pick.odds)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Strict Anonymity Guardrail Notice */}
              <div className="rounded-xl bg-[#0D1628] border border-[#1E2E4A] p-3 flex items-start gap-2.5 text-[11px] text-slate-400 leading-snug">
                <ShieldCheck className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Opponent identities and individual tickets stay hidden until tip-off. Splits above aggregate anonymized order flow across Spread, Total, and Moneyline.
                </span>
              </div>
            </>
          ) : (
            <>
              {/* Field Exposure % Split Bars (Live / Final) */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold tracking-wider text-white uppercase">
                  Field Exposure Split
                </h3>

                {exposures.map((market) => {
                  const [left, right] = market.sides;
                  return (
                    <div
                      key={market.market}
                      className="bg-[#0D1628] border border-[#1E2E4A] rounded-xl p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200">{market.title}</span>
                        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {market.totalEntries} bets · {formatChips(market.totalChips)}
                        </span>
                      </div>

                      {market.totalEntries === 0 ? (
                        <div className="text-[11px] font-mono text-slate-500">
                          No wagers placed on this market.
                        </div>
                      ) : (
                        <>
                          <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#0A1120] border border-[#1E2E4A]">
                            <div
                              className="h-full bg-[#38BDF8] transition-all duration-300"
                              style={{ width: `${left.chipPct}%` }}
                            />
                            <div
                              className="h-full bg-[#D4AF37] transition-all duration-300"
                              style={{ width: `${right.chipPct}%` }}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                            <div className="min-w-0">
                              <div className="font-sans font-semibold text-[#38BDF8] truncate">
                                {left.entryPct}% {left.label}
                              </div>
                              <div className="text-slate-400">
                                {formatChips(left.chips)} ({left.entries})
                              </div>
                            </div>

                            <div className="min-w-0 text-right">
                              <div className="font-sans font-semibold text-[#D4AF37] truncate">
                                {right.entryPct}% {right.label}
                              </div>
                              <div className="text-slate-400">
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

              {/* Exposed Picks Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold tracking-wider text-white uppercase">
                    Exposed Picks
                  </h3>

                  <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#0D1628] border border-[#1E2E4A] rounded-lg">
                    {MARKET_FILTERS.map((mf) => {
                      const active = marketFilter === mf;
                      return (
                        <button
                          key={mf}
                          type="button"
                          onClick={() => setMarketFilter(mf)}
                          className={`px-2 py-1 text-[10px] font-mono font-semibold rounded-md transition-colors ${
                            active ? 'bg-[#1E2E4A] text-white' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {mf === 'ALL' ? 'All' : mf === 'MONEYLINE' ? 'ML' : mf.slice(0, 1) + mf.slice(1).toLowerCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[#0D1628] border border-[#1E2E4A] rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#0A1120] border-b border-[#1E2E4A] text-[10px] font-mono text-slate-400 uppercase tracking-wide">
                        <th className="py-2 px-3 font-semibold">Player</th>
                        <th className="py-2 px-2 font-semibold">Side</th>
                        <th className="py-2 px-2 font-semibold text-right">Odds</th>
                        <th className="py-2 px-3 font-semibold text-right">Chips</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E2E4A]/70 text-xs">
                      {gamePicks.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-5 text-center font-mono text-[11px] text-slate-500">
                            No picks in this market.
                          </td>
                        </tr>
                      ) : (
                        gamePicks.map((pick) => {
                          const isYou = pick.playerId === 'USER';
                          return (
                            <tr
                              key={pick.id}
                              className={isYou ? 'bg-[#D4AF37]/12' : ''}
                            >
                              <td className="py-2 px-3 font-medium text-slate-100 whitespace-nowrap">
                                {pick.playerHandle}
                                {isYou && (
                                  <span className="ml-1 text-[10px] font-mono text-[#D4AF37]">
                                    (You)
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-2 whitespace-nowrap">
                                <div className="text-slate-200 leading-tight">{pick.selectionLabel}</div>
                                <div className="text-[10px] font-mono text-slate-400">
                                  {getMarketLabel(pick.market)}
                                </div>
                              </td>
                              <td className="py-2 px-2 text-right font-mono tabular-nums text-sky-300 whitespace-nowrap">
                                {formatAmericanOdds(pick.odds)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold tabular-nums text-white whitespace-nowrap">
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
