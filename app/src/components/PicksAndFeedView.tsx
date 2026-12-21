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
      <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#22C55E]">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Won</span>
      </span>
    );
  }
  if (status === 'LOST') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#F87171]">
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Lost</span>
      </span>
    );
  }
  if (status === 'PUSH') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#DFB94E]">
        <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Push</span>
      </span>
    );
  }
  if (status === 'VOID') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#A7B6CC]">
        <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Void</span>
      </span>
    );
  }
  if (isLocked) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#22C55E]">
        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Revealed</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#DFB94E]">
      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
      <span>Hidden</span>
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
        className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl p-4 space-y-2.5 surface-elevated"
      >
        <div className="flex items-center justify-between gap-2 text-[12px] text-[#A7B6CC]">
          <span className="font-mono truncate">
            <strong className="text-[#38BDF8]">{pick.league}</strong> · {pick.matchupLabel} · {getMarketLabel(pick.market)}
          </span>
          <StatusLabel status={pick.status} isLocked={pick.isGameLocked} />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[15px] font-bold text-[#F4F7FB] truncate">
            {pick.selectionLabel}
          </span>
          <span className="font-mono text-[13px] font-bold text-[#38BDF8] tabular-nums shrink-0">
            {formatAmericanOdds(pick.odds)}
          </span>
        </div>

        <div className="pt-2.5 border-t border-[#1C2A44] grid grid-cols-3 gap-2 font-mono tabular-nums text-[13px]">
          <div>
            <div className="font-sans text-[12px] text-[#8093B0]">Risk</div>
            <div className="font-semibold text-[#F4F7FB]">{formatChips(pick.stake)}</div>
          </div>
          <div className="text-center">
            <div className="font-sans text-[12px] text-[#8093B0]">
              {isSettled ? 'Result' : 'To win'}
            </div>
            {isSettled ? (
              <div
                className={`font-semibold ${
                  pick.netPnL > 0
                    ? 'text-[#22C55E]'
                    : pick.netPnL < 0
                    ? 'text-[#F87171]'
                    : 'text-[#DFB94E]'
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
            <div className="font-sans text-[12px] text-[#8093B0]">Payout</div>
            <div className="font-semibold text-[#D8E2F0]">
              {formatChips(pick.totalPayout)}
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section aria-label="My slip and anonymous order flow" className="space-y-4">
      {/* Connected 3-Segment Sub-Tab Control */}
      <div
        role="tablist"
        aria-label="Picks sections"
        className="grid grid-cols-3 gap-1 p-1 bg-[#0C1322] border border-[#1C2A44] rounded-xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'OPEN'}
          onClick={() => setSubTab('OPEN')}
          className={`min-h-[38px] px-2 text-[13px] font-semibold rounded-lg transition-[background-color,color] duration-150 ease-snappy whitespace-nowrap ${
            subTab === 'OPEN'
              ? 'bg-[#DFB94E] text-[#070B14] font-bold'
              : 'text-[#A7B6CC] hover:text-[#F4F7FB]'
          }`}
        >
          My slip ({activePicks.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'FEED'}
          onClick={() => setSubTab('FEED')}
          className={`min-h-[38px] px-2 text-[13px] font-semibold rounded-lg transition-[background-color,color] duration-150 ease-snappy whitespace-nowrap ${
            subTab === 'FEED'
              ? 'bg-[#DFB94E] text-[#070B14] font-bold'
              : 'text-[#A7B6CC] hover:text-[#F4F7FB]'
          }`}
        >
          Order flow
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'HISTORY'}
          onClick={() => setSubTab('HISTORY')}
          className={`min-h-[38px] px-2 text-[13px] font-semibold rounded-lg transition-[background-color,color] duration-150 ease-snappy whitespace-nowrap ${
            subTab === 'HISTORY'
              ? 'bg-[#DFB94E] text-[#070B14] font-bold'
              : 'text-[#A7B6CC] hover:text-[#F4F7FB]'
          }`}
        >
          Settled ({settledPicks.length})
        </button>
      </div>

      {/* TAB 1: MY SLIP */}
      {subTab === 'OPEN' && (
        <div className="space-y-3">
          {activePicks.length > 0 && (
            <div className="px-1 flex items-center justify-between text-[13px] font-mono text-[#A7B6CC] tabular-nums">
              <span>
                Pending: <strong className="text-[#F4F7FB]">{formatChips(openRiskTotal)}</strong>
              </span>
              <span>
                Max return: <strong className="text-[#22C55E]">{formatChips(maxPayoutTotal)}</strong>
              </span>
            </div>
          )}

          {activePicks.length === 0 ? (
            <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl p-8 text-center space-y-3 surface-elevated">
              <p className="text-[15px] font-semibold text-[#F4F7FB]">No active wagers</p>
              <p className="text-[13px] text-[#A7B6CC]">
                Place final pregame wagers on the Board to meet the 12,000 minimum.
              </p>
              <button
                type="button"
                onClick={onGoToBoard}
                className="h-10 px-4 text-[13px] font-bold rounded-xl bg-[#DFB94E] text-[#070B14] hover:bg-[#EACA6B] transition-[background-color,transform] duration-150 ease-snappy active:scale-[0.98]"
              >
                Browse live lines
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">{activePicks.map(renderPickCard)}</div>
          )}
        </div>
      )}

      {/* TAB 2: OPEN MARKET HEAT + ANONYMOUS LIVE ORDER FLOW */}
      {subTab === 'FEED' && (
        <div className="space-y-4">
          {/* Open-Game Anonymous Market Heat Bars */}
          {hottestOpenGames.length > 0 && (
            <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl overflow-hidden surface-elevated">
              <div className="px-4 py-3 bg-[#0C1526] border-b border-[#1C2A44] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Flame className="w-4 h-4 text-[#DFB94E] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#F4F7FB] leading-tight">
                      Open market heat
                    </h2>
                    <div className="text-[12px] text-[#8093B0]">
                      Anonymous chip split · Zero usernames
                    </div>
                  </div>
                </div>
                <span className="text-[12px] font-mono text-[#A7B6CC] shrink-0 tabular-nums">
                  {hottestOpenGames.length} open
                </span>
              </div>

              <div className="divide-y divide-[#1C2A44]/85">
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
                        className="w-full px-4 py-3 text-left hover:bg-white/[0.025] transition-[background-color] duration-150 ease-snappy space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[12px] font-mono font-bold text-[#38BDF8] shrink-0">
                              {summary.league}
                            </span>
                            <span className="text-[14px] font-semibold text-[#F4F7FB] truncate">
                              {summary.matchupLabel}
                            </span>
                            <span className="text-[12px] font-mono text-[#8093B0] shrink-0">
                              {summary.startTimeLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 font-mono text-[12px] tabular-nums">
                            <span className="text-[#D8E2F0] font-semibold">
                              {formatCompactFlow(summary.totalChips)} flow
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-[#8093B0] transition-[transform] duration-[180ms] ease-snappy ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                        </div>

                        {/* Compact Spread Split Heat Bar */}
                        <div className="space-y-1.5">
                          <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-[#070B14]">
                            <div
                              className="h-full bg-[#38BDF8] transition-[width] duration-[220ms] ease-snappy"
                              style={{ width: `${spread.sides[0].pct}%` }}
                            />
                            <div
                              className="h-full bg-[#DFB94E] transition-[width] duration-[220ms] ease-snappy"
                              style={{ width: `${spread.sides[1].pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[12px] font-mono tabular-nums">
                            <span className="text-[#38BDF8] truncate">
                              {spread.sides[0].pct}% {spread.sides[0].label}
                            </span>
                            <span className="text-[#DFB94E] truncate ml-2">
                              {spread.sides[1].label} {spread.sides[1].pct}%
                            </span>
                          </div>
                        </div>
                      </button>

                      {/* Expanded All 3 Markets Heat Breakdown */}
                      {isOpen && (
                        <div className="px-4 pb-3.5 pt-2.5 bg-[#09101E] border-t border-[#1C2A44] space-y-3">
                          {summary.markets.map((mkt) => (
                            <div key={mkt.market} className="space-y-1.5">
                              <div className="flex items-center justify-between text-[12px] font-mono">
                                <span className="font-sans text-[#F4F7FB] font-semibold">
                                  {mkt.title}
                                </span>
                                <span className="text-[#8093B0] tabular-nums">
                                  {mkt.betsCount} anon · {formatCompactFlow(mkt.totalChips)}
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#111B2E]">
                                <div
                                  className="h-full bg-[#38BDF8] transition-[width] duration-[220ms] ease-snappy"
                                  style={{ width: `${mkt.sides[0].pct}%` }}
                                />
                                <div
                                  className="h-full bg-[#DFB94E] transition-[width] duration-[220ms] ease-snappy"
                                  style={{ width: `${mkt.sides[1].pct}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[12px] font-mono tabular-nums">
                                <span className="text-[#7DD3FC]">
                                  {mkt.sides[0].label} · {formatCompactFlow(mkt.sides[0].chips)} ({mkt.sides[0].pct}%)
                                </span>
                                <span className="text-[#F6E2A1]">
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
          <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl overflow-hidden surface-elevated">
            <div className="px-4 py-3 bg-[#0C1526] border-b border-[#1C2A44] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio
                  className={`w-4 h-4 ${isFeedPaused ? 'text-[#8093B0]' : 'text-[#22C55E]'}`}
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#F4F7FB] leading-tight">
                    Anonymous live tape
                  </h2>
                  <div className="text-[12px] text-[#8093B0]">
                    Zero usernames · Real-time order flow
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleFeedPause}
                className="h-8 px-3 rounded-lg border border-[#2A3E63] bg-[#09101E] text-[12px] font-mono text-[#D8E2F0] hover:text-white hover:border-[#38BDF8]/55 inline-flex items-center gap-1.5 transition-[border-color,color] duration-150 ease-snappy"
              >
                {isFeedPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                <span>{isFeedPaused ? 'Resume' : 'Live'}</span>
              </button>
            </div>

            <div className="px-4 py-2 bg-[#09101E] border-b border-[#1C2A44] flex items-center justify-between text-[12px] font-medium text-[#8093B0]">
              <span>Game · Side · Time</span>
              <span>Chips · Odds</span>
            </div>

            <div className="divide-y divide-[#1C2A44]/80 max-h-[52vh] overflow-y-auto">
              {liveFeed.length === 0 ? (
                <div className="px-4 py-8 text-center text-[13px] text-[#8093B0]">
                  No wagers hit the tape yet for today’s slate.
                </div>
              ) : (
                liveFeed.map((entry) => (
                  <div
                    key={entry.id}
                    className={`px-4 py-2.5 flex items-center justify-between gap-2 ${
                      entry.isUserJustPlaced ? 'bg-[#DFB94E]/12' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#F4F7FB] truncate">
                        {entry.sideLabel}
                      </div>
                      <div className="text-[12px] font-mono text-[#8093B0] tabular-nums mt-0.5">
                        <span className="text-[#38BDF8]">{entry.league}</span> · {entry.gameShort} · {entry.timestamp}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div
                        className={`text-[13px] font-bold ${
                          entry.isUserJustPlaced
                            ? 'text-[#DFB94E]'
                            : entry.chips >= 3000
                            ? 'text-[#22C55E]'
                            : 'text-[#F4F7FB]'
                        }`}
                      >
                        {formatChips(entry.chips)}
                      </div>
                      <div className="text-[12px] text-[#A7B6CC]">
                        {formatAmericanOdds(entry.odds)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SETTLED HISTORY */}
      {subTab === 'HISTORY' && (
        <div className="space-y-2.5">
          {settledPicks.length === 0 ? (
            <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl p-8 text-center space-y-2 surface-elevated">
              <p className="text-[15px] font-semibold text-[#F4F7FB]">No settled wagers yet</p>
              <p className="text-[13px] text-[#A7B6CC]">
                Settled wagers appear here automatically once games go final.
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
