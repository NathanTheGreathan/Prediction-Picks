import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Eye,
  Flame,
  Lock,
  MinusCircle,
  Pause,
  Play,
  Radio,
  XCircle,
} from 'lucide-react';
import {
  formatAmericanOdds,
  formatChips,
  formatCompactFlow,
  formatSignedChips,
  getMarketLabel,
} from '../engine/bettingEngine';
import {
  LiveFeedEntry,
  OpenGameHeatSummary,
  PicksSubTab,
  PickStatus,
  PlacedPick,
} from '../types/wager';

interface PicksAndFeedViewProps {
  userPicks: PlacedPick[];
  liveFeed: LiveFeedEntry[];
  openGameHeat: OpenGameHeatSummary[];
  isFeedPaused: boolean;
  onToggleFeedPause: () => void;
  subTab: PicksSubTab;
  setSubTab: (tab: PicksSubTab) => void;
  onGoToBoard: () => void;
}

function StatusLabel({ status, isLocked }: { status: PickStatus; isLocked: boolean }) {
  if (status === 'WON') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#22C55E]">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>WON</span>
      </span>
    );
  }
  if (status === 'LOST') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-rose-400">
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>LOST</span>
      </span>
    );
  }
  if (status === 'PUSH') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#D4AF37]">
        <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>PUSH</span>
      </span>
    );
  }
  if (status === 'VOID') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-400">
        <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>VOID</span>
      </span>
    );
  }
  if (isLocked) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#22C55E]">
        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
        <span>REVEALED</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#D4AF37]">
      <Lock className="w-3 h-3" aria-hidden="true" />
      <span>HIDDEN</span>
    </span>
  );
}

export const PicksAndFeedView: React.FC<PicksAndFeedViewProps> = ({
  userPicks,
  liveFeed,
  openGameHeat,
  isFeedPaused,
  onToggleFeedPause,
  subTab,
  setSubTab,
  onGoToBoard,
}) => {
  const [expandedHeatId, setExpandedHeatId] = useState<string | null>(
    openGameHeat[0]?.gameId ?? null
  );

  const activePicks = userPicks.filter(
    (p) => p.status === 'OPEN' || p.status === 'LOCKED'
  );
  const settledPicks = userPicks.filter(
    (p) =>
      p.status === 'WON' ||
      p.status === 'LOST' ||
      p.status === 'PUSH' ||
      p.status === 'VOID'
  );

  const openRiskTotal = activePicks.reduce((s, p) => s + p.stake, 0);
  const maxPayoutTotal = activePicks.reduce((s, p) => s + p.totalPayout, 0);

  const hottestOpenGames = useMemo(
    () =>
      openGameHeat
        .filter((g) => g.totalChips > 0)
        .sort((a, b) => b.totalChips - a.totalChips),
    [openGameHeat]
  );

  const renderPickCard = (pick: PlacedPick) => {
    const isSettled =
      pick.status === 'WON' || pick.status === 'LOST' || pick.status === 'PUSH';
    return (
      <article
        key={pick.id}
        className="bg-[#131E33] border border-[#1E2E4A] rounded-xl p-3.5 space-y-2"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="font-mono truncate">
            <strong className="text-[#38BDF8]">{pick.league}</strong> · {pick.matchupLabel} · {getMarketLabel(pick.market)}
          </span>
          <StatusLabel status={pick.status} isLocked={pick.isGameLocked} />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-white truncate">
            {pick.selectionLabel}
          </span>
          <span className="font-mono text-xs font-bold text-[#38BDF8] tabular-nums shrink-0">
            {formatAmericanOdds(pick.odds)}
          </span>
        </div>

        <div className="pt-2 border-t border-[#1E2E4A]/80 grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
          <div>
            <div className="text-[10px] text-slate-400">Risk</div>
            <div className="font-semibold text-white">{formatChips(pick.stake)}</div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-slate-400">
              {isSettled ? 'Result' : 'To Win'}
            </div>
            {isSettled ? (
              <div
                className={`font-semibold ${
                  pick.netPnL > 0
                    ? 'text-[#22C55E]'
                    : pick.netPnL < 0
                    ? 'text-rose-400'
                    : 'text-[#D4AF37]'
                }`}
              >
                {formatSignedChips(pick.netPnL)}
              </div>
            ) : (
              <div className="font-semibold text-[#22C55E]">
                +{formatChips(pick.toWin)}
              </div>
            )}
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400">Payout</div>
            <div className="font-semibold text-slate-200">
              {formatChips(pick.totalPayout)}
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section aria-label="My Slip and Anonymous Order Flow" className="space-y-3.5">
      {/* 3 Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Picks sections"
        className="grid grid-cols-3 gap-1 p-1 bg-[#131E33] border border-[#1E2E4A] rounded-xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'OPEN'}
          onClick={() => setSubTab('OPEN')}
          className={`py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            subTab === 'OPEN'
              ? 'bg-[#D4AF37] text-[#0A1120] font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          My Slip ({activePicks.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'FEED'}
          onClick={() => setSubTab('FEED')}
          className={`py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            subTab === 'FEED'
              ? 'bg-[#D4AF37] text-[#0A1120] font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Order Flow
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'HISTORY'}
          onClick={() => setSubTab('HISTORY')}
          className={`py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            subTab === 'HISTORY'
              ? 'bg-[#D4AF37] text-[#0A1120] font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Settled ({settledPicks.length})
        </button>
      </div>

      {/* TAB 1: MY SLIP */}
      {subTab === 'OPEN' && (
        <div className="space-y-3">
          {activePicks.length > 0 && (
            <div className="px-1 flex items-center justify-between text-xs font-mono text-slate-300 tabular-nums">
              <span>
                Pending: <strong className="text-white">{formatChips(openRiskTotal)}</strong>
              </span>
              <span>
                Max Return: <strong className="text-[#22C55E]">{formatChips(maxPayoutTotal)}</strong>
              </span>
            </div>
          )}

          {activePicks.length === 0 ? (
            <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-white">No active wagers</p>
              <p className="text-xs text-slate-400">
                Place final pregame wagers on the Board to meet the 12,000 minimum.
              </p>
              <button
                type="button"
                onClick={onGoToBoard}
                className="px-4 py-2.5 text-xs font-bold rounded-xl bg-[#D4AF37] text-[#0A1120] hover:bg-[#E5C158] transition-colors"
              >
                Browse The Slate
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">{activePicks.map(renderPickCard)}</div>
          )}
        </div>
      )}

      {/* TAB 2: OPEN MARKET HEAT + ANONYMOUS LIVE ORDER FLOW */}
      {subTab === 'FEED' && (
        <div className="space-y-3.5">
          {/* Open-Game Anonymous Market Heat Bars */}
          {hottestOpenGames.length > 0 && (
            <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 bg-[#0F182A] border-b border-[#1E2E4A] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Flame className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold uppercase tracking-wide text-white leading-none">
                      Open Market Heat
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-none">
                      Anonymous chip split · zero usernames
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-400 shrink-0">
                  {hottestOpenGames.length} open
                </span>
              </div>

              <div className="divide-y divide-[#1E2E4A]/70">
                {hottestOpenGames.map((summary) => {
                  const isOpen = expandedHeatId === summary.gameId;
                  const spread = summary.markets[0];
                  return (
                    <div key={summary.gameId}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHeatId(isOpen ? null : summary.gameId)
                        }
                        aria-expanded={isOpen}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-white/[0.02] transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-mono font-bold text-[#38BDF8] shrink-0">
                              {summary.league}
                            </span>
                            <span className="text-xs font-semibold text-white truncate">
                              {summary.matchupLabel}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500 shrink-0">
                              {summary.startTimeLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] tabular-nums">
                            <span className="text-slate-300 font-semibold">
                              {formatCompactFlow(summary.totalChips)} flow
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                        </div>

                        {/* Compact Spread Split Heat Bar */}
                        <div className="space-y-1">
                          <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-[#0A1120]">
                            <div
                              className="h-full bg-[#38BDF8] transition-all duration-300"
                              style={{ width: `${spread.sides[0].pct}%` }}
                            />
                            <div
                              className="h-full bg-[#D4AF37] transition-all duration-300"
                              style={{ width: `${spread.sides[1].pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                            <span className="text-[#38BDF8] truncate">
                              {spread.sides[0].pct}% {spread.sides[0].label}
                            </span>
                            <span className="text-[#D4AF37] truncate ml-2">
                              {spread.sides[1].label} {spread.sides[1].pct}%
                            </span>
                          </div>
                        </div>
                      </button>

                      {/* Expanded All 3 Markets Heat Breakdown */}
                      {isOpen && (
                        <div className="px-3.5 pb-3 pt-1 bg-[#0A1120] border-t border-[#1E2E4A]/60 space-y-2.5">
                          {summary.markets.map((mkt) => (
                            <div key={mkt.market} className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-mono">
                                <span className="text-slate-300 font-semibold uppercase tracking-wide">
                                  {mkt.title}
                                </span>
                                <span className="text-slate-500 tabular-nums">
                                  {mkt.betsCount} anon · {formatCompactFlow(mkt.totalChips)}
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#131E33]">
                                <div
                                  className="h-full bg-[#38BDF8] transition-all duration-300"
                                  style={{ width: `${mkt.sides[0].pct}%` }}
                                />
                                <div
                                  className="h-full bg-[#D4AF37] transition-all duration-300"
                                  style={{ width: `${mkt.sides[1].pct}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                                <span className="text-sky-300">
                                  {mkt.sides[0].label} · {formatCompactFlow(mkt.sides[0].chips)} ({mkt.sides[0].pct}%)
                                </span>
                                <span className="text-[#F6DC7A]">
                                  ({mkt.sides[1].pct}%) {formatCompactFlow(mkt.sides[1].chips)} · {mkt.sides[1].label}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Anonymous Order Flow Tape */}
          <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[#0F182A] border-b border-[#1E2E4A] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio
                  className={`w-4 h-4 ${isFeedPaused ? 'text-slate-500' : 'text-[#22C55E]'}`}
                  aria-hidden="true"
                />
                <div>
                  <div className="font-display text-sm font-bold uppercase tracking-wide text-white leading-none">
                    Anonymous Live Tape
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-none">
                    Zero usernames · updates every 6–10s
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleFeedPause}
                className="h-8 px-2.5 rounded-lg border border-[#243656] bg-[#131E33] text-[11px] font-mono text-slate-200 hover:text-white inline-flex items-center gap-1"
              >
                {isFeedPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                <span>{isFeedPaused ? 'Resume' : 'Live'}</span>
              </button>
            </div>

            <div className="px-3.5 py-1.5 bg-[#0D1628] border-b border-[#1E2E4A]/70 flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase tracking-wide">
              <span>Game · Side · Time</span>
              <span>Chips · Odds</span>
            </div>

            <div className="divide-y divide-[#1E2E4A]/70 max-h-[50vh] overflow-y-auto">
              {liveFeed.map((entry) => (
                <div
                  key={entry.id}
                  className={`px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                    entry.isUserJustPlaced ? 'bg-[#D4AF37]/12' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {entry.sideLabel}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 tabular-nums mt-0.5">
                      <span className="text-[#38BDF8]">{entry.league}</span> · {entry.gameShort} · {entry.timestamp}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div
                      className={`text-xs font-bold ${
                        entry.isUserJustPlaced
                          ? 'text-[#D4AF37]'
                          : entry.chips >= 3000
                          ? 'text-[#22C55E]'
                          : 'text-white'
                      }`}
                    >
                      {formatChips(entry.chips)}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {formatAmericanOdds(entry.odds)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SETTLED HISTORY */}
      {subTab === 'HISTORY' && (
        <div className="space-y-2.5">
          {settledPicks.length === 0 ? (
            <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-200">No settled wagers yet</p>
              <p className="text-xs text-slate-400">
                Use Tip-Off Next on the Hub or open Settings to simulate finals and settle shortfall burns.
              </p>
            </div>
          ) : (
            settledPicks.map(renderPickCard)
          )}
        </div>
      )}
    </section>
  );
};
