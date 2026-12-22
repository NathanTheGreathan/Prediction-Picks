import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Eye,
  Lock,
  Pause,
  Play,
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
      <span className="px-1.5 py-0.5 rounded-[4px] bg-[#22C55E]/[0.14] text-[11px] font-semibold text-[#22C55E]">
        Won
      </span>
    );
  }
  if (status === 'LOST') {
    return (
      <span className="px-1.5 py-0.5 rounded-[4px] bg-[#EF4444]/[0.14] text-[11px] font-semibold text-[#EF4444]">
        Lost
      </span>
    );
  }
  if (status === 'PUSH') {
    return (
      <span className="px-1.5 py-0.5 rounded-[4px] bg-[#1C1E24] text-[11px] font-semibold text-[#E5C158]">
        Push
      </span>
    );
  }
  if (status === 'VOID') {
    return (
      <span className="px-1.5 py-0.5 rounded-[4px] bg-[#1C1E24] text-[11px] font-semibold text-[#9A9EA8]">
        Void
      </span>
    );
  }
  if (isLocked) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#22C55E]">
        <Eye className="w-3 h-3" aria-hidden="true" />
        <span>Revealed</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A9EA8]">
      <Lock className="w-3 h-3" aria-hidden="true" />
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

  const renderPickRow = (pick: PlacedPick) => {
    const isSettled =
      pick.status === 'WON' || pick.status === 'LOST' || pick.status === 'PUSH';
    return (
      <article
        key={pick.id}
        className="px-3.5 py-3 bg-[#141519] space-y-2 tabular-nums"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#9A9EA8]">
          <span className="truncate">
            <strong className="text-[#F5F6F8]">{pick.league}</strong> · {pick.matchupLabel} · {getMarketLabel(pick.market)}
          </span>
          <StatusLabel status={pick.status} isLocked={pick.isGameLocked} />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[14px] font-bold text-[#F5F6F8] truncate">
            {pick.selectionLabel}
          </span>
          <span className="text-[13px] font-bold text-[#E5C158] shrink-0">
            {formatAmericanOdds(pick.odds)}
          </span>
        </div>

        <div className="pt-2 border-t border-[#20222A] grid grid-cols-3 gap-2 text-[12px]">
          <div>
            <div className="text-[11px] text-[#9A9EA8]">Risk</div>
            <div className="font-semibold text-[#F5F6F8]">{formatChips(pick.stake)}</div>
          </div>
          <div className="text-center">
            <div className="text-[11px] text-[#9A9EA8]">
              {isSettled ? 'Result' : 'To win'}
            </div>
            {isSettled ? (
              <div
                className={`font-semibold ${
                  pick.netPnL > 0
                    ? 'text-[#22C55E]'
                    : pick.netPnL < 0
                    ? 'text-[#EF4444]'
                    : 'text-[#E5C158]'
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
            <div className="text-[11px] text-[#9A9EA8]">Payout</div>
            <div className="font-semibold text-[#D2D5DD]">
              {formatChips(pick.totalPayout)}
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      aria-label="My slip and anonymous order flow"
      className="bg-[#141519] border-b lg:border border-[#272932] lg:rounded-md overflow-hidden"
    >
      {/* Underlined 3-Tab Switcher */}
      <div
        role="tablist"
        aria-label="Picks sections"
        className="grid grid-cols-3 border-b border-[#272932] bg-[#141519]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'OPEN'}
          onClick={() => setSubTab('OPEN')}
          className={`h-10 px-2 text-[13px] font-semibold border-b-2 transition-[color,border-color] duration-150 ease-snappy whitespace-nowrap ${
            subTab === 'OPEN'
              ? 'border-[#D4AF37] text-[#F5F6F8]'
              : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
          }`}
        >
          My slip ({activePicks.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'FEED'}
          onClick={() => setSubTab('FEED')}
          className={`h-10 px-2 text-[13px] font-semibold border-b-2 transition-[color,border-color] duration-150 ease-snappy whitespace-nowrap ${
            subTab === 'FEED'
              ? 'border-[#D4AF37] text-[#F5F6F8]'
              : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
          }`}
        >
          Order flow
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'HISTORY'}
          onClick={() => setSubTab('HISTORY')}
          className={`h-10 px-2 text-[13px] font-semibold border-b-2 transition-[color,border-color] duration-150 ease-snappy whitespace-nowrap ${
            subTab === 'HISTORY'
              ? 'border-[#D4AF37] text-[#F5F6F8]'
              : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
          }`}
        >
          Settled ({settledPicks.length})
        </button>
      </div>

      {/* TAB 1: MY SLIP */}
      {subTab === 'OPEN' && (
        <div>
          {activePicks.length > 0 && (
            <div className="px-3.5 py-2 bg-[#0B0C0E] border-b border-[#272932] flex items-center justify-between text-[12px] text-[#9A9EA8] tabular-nums">
              <span>
                Pending: <strong className="text-[#F5F6F8]">{formatChips(openRiskTotal)}</strong>
              </span>
              <span>
                Max return: <strong className="text-[#22C55E]">{formatChips(maxPayoutTotal)}</strong>
              </span>
            </div>
          )}

          {activePicks.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-[14px] font-semibold text-[#F5F6F8]">No active wagers</p>
              <p className="text-[12px] text-[#9A9EA8]">
                Place final pregame wagers on the Board to meet the 12,000 minimum.
              </p>
              <button
                type="button"
                onClick={onGoToBoard}
                className="h-9 px-4 text-[12px] font-bold rounded-md bg-[#D4AF37] text-[#0B0C0E] hover:bg-[#E5C158] transition-[background-color] duration-150"
              >
                Browse lines
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#272932]">{activePicks.map(renderPickRow)}</div>
          )}
        </div>
      )}

      {/* TAB 2: OPEN MARKET HEAT + ANONYMOUS LIVE ORDER FLOW */}
      {subTab === 'FEED' && (
        <div className="divide-y divide-[#272932]">
          {hottestOpenGames.length > 0 && (
            <div>
              <div className="px-3.5 py-2 bg-[#0B0C0E] border-b border-[#272932] flex items-center justify-between gap-2">
                <h2 className="text-[12px] font-semibold text-[#F5F6F8]">
                  Open market heat · Anonymized
                </h2>
                <span className="text-[11px] text-[#9A9EA8] tabular-nums">
                  {hottestOpenGames.length} open
                </span>
              </div>

              <div className="divide-y divide-[#272932]">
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
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#191B21] transition-[background-color] duration-150 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[11px] font-bold text-[#9A9EA8] shrink-0">
                              {summary.league}
                            </span>
                            <span className="text-[13px] font-semibold text-[#F5F6F8] truncate">
                              {summary.matchupLabel}
                            </span>
                            <span className="text-[11px] text-[#6E727D] shrink-0">
                              {summary.startTimeLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
                            <span className="text-[#E5C158] font-semibold">
                              {formatCompactFlow(summary.totalChips)}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-[#6E727D] transition-[transform] duration-150 ease-snappy ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="h-1 w-full overflow-hidden flex bg-[#0B0C0E]">
                            <div
                              className="h-full bg-[#8E94A0] transition-[width] duration-200 ease-snappy"
                              style={{ width: `${spread.sides[0].pct}%` }}
                            />
                            <div
                              className="h-full bg-[#D4AF37] transition-[width] duration-200 ease-snappy"
                              style={{ width: `${spread.sides[1].pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] tabular-nums">
                            <span className="text-[#D2D5DD] truncate">
                              {spread.sides[0].pct}% {spread.sides[0].label}
                            </span>
                            <span className="text-[#E5C158] truncate ml-2">
                              {spread.sides[1].label} {spread.sides[1].pct}%
                            </span>
                          </div>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="px-3.5 py-2.5 bg-[#0B0C0E] border-t border-[#272932] space-y-2.5">
                          {summary.markets.map((mkt) => (
                            <div key={mkt.market} className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] tabular-nums">
                                <span className="text-[#F5F6F8] font-semibold">{mkt.title}</span>
                                <span className="text-[#9A9EA8]">
                                  {mkt.betsCount} anon · {formatCompactFlow(mkt.totalChips)}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden flex bg-[#1C1E24]">
                                <div
                                  className="h-full bg-[#8E94A0] transition-[width] duration-200 ease-snappy"
                                  style={{ width: `${mkt.sides[0].pct}%` }}
                                />
                                <div
                                  className="h-full bg-[#D4AF37] transition-[width] duration-200 ease-snappy"
                                  style={{ width: `${mkt.sides[1].pct}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[11px] tabular-nums">
                                <span className="text-[#D2D5DD]">
                                  {mkt.sides[0].label} · {formatCompactFlow(mkt.sides[0].chips)} ({mkt.sides[0].pct}%)
                                </span>
                                <span className="text-[#E5C158]">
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
          <div>
            <div className="px-3.5 py-2.5 bg-[#101114] border-b border-[#272932] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isFeedPaused ? 'bg-[#6E727D]' : 'bg-[#22C55E] animate-live-beacon'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-[13px] font-bold text-[#F5F6F8] leading-tight">
                    Anonymous live tape
                  </h2>
                  <div className="text-[11px] text-[#9A9EA8]">
                    Zero usernames · Real-time order flow
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleFeedPause}
                className="h-7 px-2.5 rounded-md border border-[#272932] bg-[#1C1E24] text-[11px] font-semibold text-[#F5F6F8] hover:border-[#3A3D4A] inline-flex items-center gap-1"
              >
                {isFeedPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                <span>{isFeedPaused ? 'Resume' : 'Live'}</span>
              </button>
            </div>

            <div className="px-3.5 py-1.5 bg-[#0B0C0E] border-b border-[#272932] flex items-center justify-between text-[11px] font-semibold text-[#9A9EA8]">
              <span>Game · Side · Time</span>
              <span>Chips · Odds</span>
            </div>

            <div className="divide-y divide-[#272932] max-h-[54vh] overflow-y-auto">
              {liveFeed.length === 0 ? (
                <div className="px-4 py-8 text-center text-[12px] text-[#9A9EA8]">
                  No wagers hit the tape yet for today’s slate.
                </div>
              ) : (
                liveFeed.map((entry) => (
                  <div
                    key={entry.id}
                    className={`px-3.5 py-2 flex items-center justify-between gap-2 tabular-nums ${
                      entry.isUserJustPlaced ? 'bg-[#D4AF37]/[0.1]' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#F5F6F8] truncate">
                        {entry.sideLabel}
                      </div>
                      <div className="text-[11px] text-[#9A9EA8]">
                        {entry.league} · {entry.gameShort} · {entry.timestamp}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-[13px] font-bold ${
                          entry.isUserJustPlaced
                            ? 'text-[#E5C158]'
                            : 'text-[#F5F6F8]'
                        }`}
                      >
                        {formatChips(entry.chips)}
                      </div>
                      <div className="text-[11px] text-[#9A9EA8]">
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
        <div>
          {settledPicks.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <p className="text-[14px] font-semibold text-[#F5F6F8]">No settled wagers yet</p>
              <p className="text-[12px] text-[#9A9EA8]">
                Settled wagers appear here automatically once games go final.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#272932]">{settledPicks.map(renderPickRow)}</div>
          )}
        </div>
      )}
    </section>
  );
};
