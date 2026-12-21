import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Crown,
  Flame,
  Lock,
  RotateCcw,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  formatAmericanOdds,
  formatChips,
  formatShortChips,
  formatSignedChips,
  formatUsd,
  getMarketLabel,
  PAID_SPOTS,
  PRIZE_POOL,
  sortLeaderboard,
  STARTING_STACK,
} from '../engine/bettingEngine';
import {
  LeaderboardRow,
  LeaderboardSort,
  PastContestResult,
  StandingsSubTab,
} from '../types/wager';

interface LeaderboardViewProps {
  leaderboard: LeaderboardRow[];
  pastResults: PastContestResult[];
  isSettled: boolean;
  entryFeeCents?: number;
  onResetDemo?: () => void;
}

const SORT_OPTIONS: Array<{ id: LeaderboardSort; label: string }> = [
  { id: 'RANK', label: 'Stack' },
  { id: 'MAX', label: 'Max' },
  { id: 'WAGERED', label: 'Wagered' },
  { id: 'WIN_PCT', label: 'Win %' },
];

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  leaderboard,
  pastResults,
  isSettled,
  entryFeeCents = 0,
  onResetDemo,
}) => {
  const isFreeToPlay = entryFeeCents === 0;
  const [viewMode, setViewMode] = useState<StandingsSubTab>('LIVE');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedPastId, setExpandedPastId] = useState<string | null>(
    pastResults[0]?.id ?? null
  );
  const [sortBy, setSortBy] = useState<LeaderboardSort>('RANK');

  const userRow = leaderboard.find((r) => r.player.isHuman) ?? leaderboard[0];
  const leaderRow = leaderboard[0];
  const clearedCount = leaderboard.filter((r) => r.clearedMin).length;
  const sortedRows = useMemo(
    () => sortLeaderboard(leaderboard, sortBy),
    [leaderboard, sortBy]
  );

  const userNetFromStart = userRow ? userRow.totalStack - STARTING_STACK : 0;

  const pastStats = useMemo(() => {
    const totalPayout = pastResults.reduce((sum, r) => sum + r.userPayout, 0);
    const cashes = pastResults.filter((r) => r.userPayout > 0).length;
    const rankedPast = pastResults.filter((r) => r.userRank > 0);
    const avgRank =
      rankedPast.length > 0
        ? (
            rankedPast.reduce((sum, r) => sum + r.userRank, 0) /
            rankedPast.length
          ).toFixed(1)
        : '--';
    const bestRank =
      rankedPast.length > 0
        ? `#${Math.min(...rankedPast.map((r) => r.userRank))}`
        : '--';
    return { totalPayout, cashes, avgRank, bestRank };
  }, [pastResults]);

  return (
    <section aria-label="Tournament leaderboard" className="space-y-4">
      {/* Live Field vs Past Results Segmented Switcher */}
      <div
        role="tablist"
        aria-label="Standings view"
        className="grid grid-cols-2 gap-1 p-1 bg-[#0C1322] border border-[#1C2A44] rounded-xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'LIVE'}
          onClick={() => setViewMode('LIVE')}
          className={`min-h-[38px] px-3 text-[13px] font-semibold rounded-lg transition-[background-color,color] duration-150 ease-snappy whitespace-nowrap ${
            viewMode === 'LIVE'
              ? 'bg-[#DFB94E] text-[#070B14] font-bold'
              : 'text-[#A7B6CC] hover:text-[#F4F7FB]'
          }`}
        >
          Live field ({leaderboard.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'PAST'}
          onClick={() => setViewMode('PAST')}
          className={`min-h-[38px] px-3 text-[13px] font-semibold rounded-lg transition-[background-color,color] duration-150 ease-snappy whitespace-nowrap ${
            viewMode === 'PAST'
              ? 'bg-[#DFB94E] text-[#070B14] font-bold'
              : 'text-[#A7B6CC] hover:text-[#F4F7FB]'
          }`}
        >
          Past results ({pastResults.length})
        </button>
      </div>

      {viewMode === 'PAST' ? (
        <div className="space-y-4">
          {/* Unified Historical Summary Strip */}
          <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl overflow-hidden grid grid-cols-3 divide-x divide-[#1C2A44] surface-elevated">
            <div className="p-3">
              <div className="text-[12px] text-[#8093B0]">Slates</div>
              <div className="mt-1 font-mono text-[18px] font-bold text-[#F4F7FB] tabular-nums leading-tight">
                {pastResults.length}
              </div>
              <div className="text-[12px] font-mono text-[#A7B6CC] tabular-nums">
                {isFreeToPlay ? 'Completed' : `${pastStats.cashes} cashed`}
              </div>
            </div>

            <div className="p-3">
              <div className="text-[12px] text-[#8093B0]">
                {isFreeToPlay ? 'Best finish' : 'Total won'}
              </div>
              <div className="mt-1 font-mono text-[18px] font-bold text-[#22C55E] tabular-nums leading-tight">
                {isFreeToPlay ? pastStats.bestRank : formatUsd(pastStats.totalPayout)}
              </div>
              <div className="text-[12px] font-mono text-emerald-300/85 tabular-nums truncate">
                {isFreeToPlay ? 'Free-to-play' : `Top ${PAID_SPOTS} paid`}
              </div>
            </div>

            <div className="p-3">
              <div className="text-[12px] text-[#8093B0]">Avg finish</div>
              <div className="mt-1 font-mono text-[18px] font-bold text-[#DFB94E] tabular-nums leading-tight">
                {pastStats.avgRank === '--' ? '--' : `#${pastStats.avgRank}`}
              </div>
              <div className="text-[12px] font-mono text-[#A7B6CC] tabular-nums">
                All slates
              </div>
            </div>
          </div>

          {/* Expandable Past Contest Cards */}
          {pastResults.length === 0 ? (
            <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl p-8 text-center space-y-2 surface-elevated">
              <p className="text-[15px] font-semibold text-[#F4F7FB]">No past contests yet</p>
              <p className="text-[13px] text-[#A7B6CC]">
                Settled daily slates appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pastResults.map((contest) => {
                const isExpanded = expandedPastId === contest.id;
                const isPastFree = contest.entryFeeCents === 0;
                const cashed = !isPastFree && contest.userPayout > 0;
                const netFromStart = contest.userFinalStack - STARTING_STACK;

                return (
                  <div
                    key={contest.id}
                    className={`bg-[#111B2E] border rounded-2xl overflow-hidden surface-elevated ${
                      cashed ? 'border-[#22C55E]/40' : 'border-[#1C2A44]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedPastId(isExpanded ? null : contest.id)}
                      aria-expanded={isExpanded}
                      className="w-full p-4 text-left hover:bg-white/[0.025] transition-[background-color] duration-150 ease-snappy space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[12px] font-mono text-[#A7B6CC]">
                            <Calendar className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                            <span>{contest.dateLabel}</span>
                            <span className="text-[#314569]" aria-hidden="true">·</span>
                            <span>{contest.totalPlayers} entries</span>
                            <span className="text-[#314569]" aria-hidden="true">·</span>
                            <span>
                              {!isPastFree
                                ? `${formatUsd(contest.prizePool)} pool`
                                : 'Free-to-play'}
                            </span>
                          </div>
                          <div className="text-[16px] font-bold tracking-[-0.015em] text-[#F4F7FB] leading-tight mt-1 truncate">
                            {contest.title}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right font-mono tabular-nums">
                            <div
                              className={`text-[14px] font-bold leading-tight ${
                                cashed || contest.userRank === 1
                                  ? 'text-[#22C55E]'
                                  : 'text-[#F4F7FB]'
                              }`}
                            >
                              {!isPastFree
                                ? cashed
                                  ? formatUsd(contest.userPayout)
                                  : '$0'
                                : formatShortChips(contest.userFinalStack)}
                            </div>
                            <div className="text-[12px] text-[#DFB94E] font-semibold">
                              {contest.userRank > 0 ? `#${contest.userRank} finish` : 'Did not enter'}
                            </div>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-[#8093B0] transition-[transform] duration-[180ms] ease-snappy ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[12px] font-mono tabular-nums pt-2 border-t border-[#1C2A44]/85">
                        <span className="text-[#A7B6CC]">
                          Stack <strong className="text-[#F4F7FB]">{formatChips(contest.userFinalStack)}</strong>{' '}
                          <span className={netFromStart >= 0 ? 'text-[#22C55E]' : 'text-[#F87171]'}>
                            ({formatSignedChips(netFromStart)})
                          </span>
                        </span>
                        <span className="text-[#A7B6CC]">
                          {contest.userRecord}
                          {contest.userBurnedChips > 0 && (
                            <span className="ml-1.5 text-[#F87171] font-semibold">
                              -{formatShortChips(contest.userBurnedChips)} burn
                            </span>
                          )}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-4 pb-3.5 pt-2.5 bg-[#09101E] border-t border-[#1C2A44] space-y-2">
                        <div className="flex items-center justify-between text-[12px] font-medium text-[#8093B0]">
                          <span>Final standings</span>
                          <span>{isPastFree ? 'Final stack' : 'Stack · Payout'}</span>
                        </div>
                        <div className="divide-y divide-[#1C2A44]/80 border border-[#1C2A44] rounded-xl overflow-hidden bg-[#111B2E]">
                          {contest.topStandings.map((row) => (
                            <div
                              key={`${contest.id}-${row.rank}-${row.handle}`}
                              className={`px-3 py-2.5 flex items-center justify-between gap-2 text-[13px] ${
                                row.isHuman ? 'bg-[#DFB94E]/10' : ''
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-6 font-mono text-[12px] font-bold text-[#A7B6CC] text-center shrink-0">
                                  {row.rank === 1 ? (
                                    <Crown className="w-4 h-4 text-[#DFB94E] mx-auto" aria-label="1st place" />
                                  ) : (
                                    `#${row.rank}`
                                  )}
                                </span>
                                <div
                                  className="w-7 h-7 rounded-lg flex items-center justify-center font-mono text-[11px] font-bold text-[#070B14] shrink-0"
                                  style={{ backgroundColor: row.accentColor }}
                                >
                                  {row.initials}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-[#F4F7FB] truncate">
                                    {row.handle}{' '}
                                    {row.isHuman && (
                                      <span className="text-[11px] font-mono text-[#DFB94E]">(You)</span>
                                    )}
                                  </div>
                                  <div className="text-[12px] font-mono text-[#8093B0]">
                                    {row.record}
                                    {row.burnedChips > 0 && (
                                      <span className="ml-1.5 text-[#F87171]">
                                        -{formatShortChips(row.burnedChips)} burn
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right font-mono tabular-nums shrink-0">
                                <div className="text-[13px] font-bold text-[#F4F7FB]">
                                  {formatChips(row.finalStack)}
                                </div>
                                {!isPastFree && (
                                  <div
                                    className={`text-[12px] font-semibold ${
                                      row.payoutAmount > 0 ? 'text-[#22C55E]' : 'text-[#6B7E9E]'
                                    }`}
                                  >
                                    {row.payoutAmount > 0 ? formatUsd(row.payoutAmount) : '--'}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Post-Slate Final Recap Banner */}
          {isSettled ? (
            <div
              className={`rounded-2xl p-4 sm:p-5 border space-y-3.5 surface-elevated ${
                userRow.inTheMoney
                  ? 'bg-[#111B2E] border-[#22C55E]/45'
                  : 'bg-[#111B2E] border-[#2A3E63]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <h2 className="text-[22px] font-extrabold tracking-[-0.02em] text-[#F4F7FB] leading-tight">
                    #{userRow.rank} finish{' '}
                    <span className="text-[14px] font-mono font-medium text-[#A7B6CC]">
                      of {leaderboard.length}
                    </span>
                  </h2>
                  <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#DFB94E]">
                    <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Final slate recap</span>
                  </div>
                </div>

                <div
                  className={`px-3 py-2 rounded-xl border text-right shrink-0 ${
                    isFreeToPlay || userRow.inTheMoney
                      ? 'bg-[#22C55E]/14 border-[#22C55E]/40'
                      : 'bg-[#09101E] border-[#1C2A44]'
                  }`}
                >
                  <div className="text-[12px] text-[#A7B6CC]">
                    {isFreeToPlay ? 'Final stack' : 'Payout'}
                  </div>
                  <div
                    className={`font-mono text-[16px] font-bold tabular-nums leading-tight ${
                      isFreeToPlay || userRow.inTheMoney ? 'text-[#22C55E]' : 'text-[#A7B6CC]'
                    }`}
                  >
                    {isFreeToPlay
                      ? formatShortChips(userRow.totalStack)
                      : userRow.inTheMoney
                      ? formatUsd(userRow.payoutAmount)
                      : '$0'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-[13px] pt-3 border-t border-[#1C2A44]">
                <div>
                  <div className="font-sans text-[12px] text-[#8093B0]">Net stack</div>
                  <div
                    className={`font-bold ${
                      userNetFromStart > 0
                        ? 'text-[#22C55E]'
                        : userNetFromStart < 0
                        ? 'text-[#F87171]'
                        : 'text-[#F4F7FB]'
                    }`}
                  >
                    {formatSignedChips(userNetFromStart)}
                  </div>
                </div>
                <div className="text-center">
                  <div className="font-sans text-[12px] text-[#8093B0]">Record</div>
                  <div className="font-bold text-[#F4F7FB]">
                    {userRow.player.wins}-{userRow.player.losses}
                    {userRow.player.pushes > 0 ? `-${userRow.player.pushes}` : ''}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-sans text-[12px] text-[#8093B0]">Burned</div>
                  <div
                    className={`font-bold ${
                      userRow.player.burnedChips > 0 ? 'text-[#F87171]' : 'text-[#22C55E]'
                    }`}
                  >
                    {userRow.player.burnedChips > 0
                      ? `-${formatChips(userRow.player.burnedChips)}`
                      : 'None'}
                  </div>
                </div>
              </div>

              {onResetDemo && (
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="w-full min-h-[42px] rounded-xl bg-[#09101E] border border-[#2A3E63] hover:border-[#DFB94E]/50 text-[#D8E2F0] hover:text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-[border-color,color] duration-150 ease-snappy"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play fresh 20K slate</span>
                </button>
              )}
            </div>
          ) : (
            /* Live Unified Standings Summary Strip */
            <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl overflow-hidden grid grid-cols-3 divide-x divide-[#1C2A44] surface-elevated">
              <div className="p-3">
                <div className="flex items-center justify-between text-[12px] text-[#8093B0]">
                  <span>Rank</span>
                  {userRow.rankDelta > 0 ? (
                    <span className="font-mono text-[#22C55E] font-bold">+{userRow.rankDelta}</span>
                  ) : userRow.rankDelta < 0 ? (
                    <span className="font-mono text-[#F87171] font-bold">{userRow.rankDelta}</span>
                  ) : null}
                </div>
                <div className="mt-1 font-mono text-[20px] font-bold text-[#DFB94E] tabular-nums leading-tight">
                  #{userRow.rank}
                  <span className="text-[12px] font-medium text-[#8093B0]">
                    /{leaderboard.length}
                  </span>
                </div>
                <div className="text-[12px] font-mono text-[#A7B6CC] tabular-nums truncate">
                  {isFreeToPlay
                    ? 'Free-to-play'
                    : userRow.inTheMoney
                    ? `${formatUsd(userRow.payoutAmount)} proj`
                    : `-${formatShortChips(userRow.gapToBubble)} ITM`}
                </div>
              </div>

              <div className="p-3">
                <div className="text-[12px] text-[#8093B0]">Max stack</div>
                <div className="mt-1 font-mono text-[18px] font-bold text-[#38BDF8] tabular-nums leading-tight">
                  {formatShortChips(userRow.maxPotentialStack)}
                </div>
                <div className="text-[12px] font-mono text-[#A7B6CC] tabular-nums truncate">
                  {userRow.sweatCount} sweat ·{' '}
                  <span className={userRow.aliveToWin ? 'text-[#22C55E]' : 'text-[#8093B0]'}>
                    {userRow.aliveToWin ? 'Alive' : 'Chasing'}
                  </span>
                </div>
              </div>

              <div className="p-3">
                <div className="text-[12px] text-[#8093B0]">Leader</div>
                <div className="mt-1 font-mono text-[18px] font-bold text-[#F4F7FB] tabular-nums leading-tight">
                  {formatShortChips(leaderRow.totalStack)}
                </div>
                <div className="text-[12px] font-mono text-[#22C55E] tabular-nums truncate">
                  {clearedCount}/{leaderboard.length} cleared
                </div>
              </div>
            </div>
          )}

          {/* Connected Sort Segmented Bar */}
          <div
            role="tablist"
            aria-label="Sort leaderboard"
            className="grid grid-cols-4 gap-1 p-1 bg-[#0C1322] border border-[#1C2A44] rounded-xl"
          >
            {SORT_OPTIONS.map((opt) => {
              const active = sortBy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSortBy(opt.id)}
                  className={`min-h-[34px] px-2 text-[12px] font-semibold rounded-lg transition-[background-color,color] duration-150 ease-snappy whitespace-nowrap ${
                    active
                      ? 'bg-[#DFB94E] text-[#070B14] font-bold'
                      : 'text-[#A7B6CC] hover:text-[#F4F7FB]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Expandable Field Standings */}
          <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl overflow-hidden surface-elevated">
            <div className="px-4 py-3 bg-[#0C1526] border-b border-[#1C2A44] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-[#DFB94E] shrink-0" aria-hidden="true" />
                <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#F4F7FB] truncate">
                  {isFreeToPlay
                    ? `Free-to-play field · ${leaderboard.length} entries`
                    : `${formatUsd(PRIZE_POOL)} field · Top ${PAID_SPOTS} paid`}
                </h2>
              </div>
              <span className="text-[12px] text-[#8093B0] shrink-0">
                Tap row for picks
              </span>
            </div>

            <div className="divide-y divide-[#1C2A44]">
              {sortedRows.map((row, idx) => {
                const {
                  player,
                  rank,
                  rankDelta,
                  totalStack,
                  maxPotentialStack,
                  payoutAmount,
                  inTheMoney,
                  sweatCount,
                  aliveToWin,
                  winPercent,
                  clearedMin,
                  shortfall,
                } = row;
                const isExpanded = expandedId === player.id;
                const showBubbleDivider = !isFreeToPlay && sortBy === 'RANK' && idx === PAID_SPOTS;

                return (
                  <React.Fragment key={player.id}>
                    {showBubbleDivider && (
                      <div className="px-4 py-1.5 bg-[#09101E] border-y border-dashed border-[#22C55E]/40 flex items-center justify-between text-[12px] font-mono text-[#22C55E]">
                        <span>Top {PAID_SPOTS} in the money</span>
                        <span className="text-[#8093B0]">Bubble line</span>
                      </div>
                    )}

                    <div className={player.isHuman ? 'bg-[#DFB94E]/[0.07]' : ''}>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : player.id)}
                        aria-expanded={isExpanded}
                        className="w-full p-3.5 text-left hover:bg-white/[0.025] transition-[background-color] duration-150 ease-snappy space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DFB94E]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 flex flex-col items-center justify-center font-mono leading-none shrink-0">
                              {rank === 1 ? (
                                <Crown className="w-4 h-4 text-[#DFB94E]" aria-label="Rank 1" />
                              ) : (
                                <span
                                  className={`text-[13px] font-bold tabular-nums ${
                                    inTheMoney ? 'text-[#22C55E]' : 'text-[#A7B6CC]'
                                  }`}
                                >
                                  #{rank}
                                </span>
                              )}
                              {rankDelta > 0 ? (
                                <span className="mt-0.5 inline-flex items-center text-[10px] font-bold text-[#22C55E] tabular-nums">
                                  <TrendingUp className="w-2.5 h-2.5 mr-0.5" aria-hidden="true" />
                                  {rankDelta}
                                </span>
                              ) : rankDelta < 0 ? (
                                <span className="mt-0.5 inline-flex items-center text-[10px] font-bold text-[#F87171] tabular-nums">
                                  <TrendingDown className="w-2.5 h-2.5 mr-0.5" aria-hidden="true" />
                                  {Math.abs(rankDelta)}
                                </span>
                              ) : null}
                            </div>

                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center font-mono text-[11px] font-bold text-[#070B14] shrink-0"
                              style={{ backgroundColor: player.accentColor }}
                            >
                              {player.initials}
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#F4F7FB]">
                                <span className="truncate">{player.handle}</span>
                                {player.isHuman && (
                                  <span className="text-[11px] font-mono text-[#DFB94E] shrink-0">
                                    (You)
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-[12px] font-mono text-[#8093B0] tabular-nums">
                                {inTheMoney && (
                                  <>
                                    <span className="text-[#22C55E] font-semibold">
                                      {formatUsd(payoutAmount)}
                                    </span>
                                    <span className="text-[#314569]" aria-hidden="true">·</span>
                                  </>
                                )}
                                <span>
                                  {winPercent === null ? '--' : `${winPercent}%`} win
                                </span>
                                {!isSettled && (
                                  <>
                                    <span className="text-[#314569]" aria-hidden="true">·</span>
                                    <span className={aliveToWin ? 'text-[#38BDF8]' : 'text-[#8093B0]'}>
                                      {sweatCount} live
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right font-mono tabular-nums">
                              <div className="text-[14px] font-bold text-[#F4F7FB] leading-tight">
                                {formatChips(totalStack)}
                              </div>
                              <div className="text-[12px] text-[#38BDF8] leading-tight">
                                Max {formatShortChips(maxPotentialStack)}
                              </div>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 text-[#8093B0] transition-[transform] duration-[180ms] ease-snappy ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                        </div>

                        {/* Wagered + 12k Clearance / Burn Status */}
                        <div className="pl-9 flex items-center justify-between gap-2 text-[12px] font-mono tabular-nums">
                          <span className="text-[#A7B6CC] truncate">
                            Wagered <strong className="text-[#F4F7FB]">{formatChips(player.totalWagered)}</strong>
                            <span className="mx-1.5 text-[#314569]">·</span>
                            {formatShortChips(player.availableChips)}/{formatShortChips(player.pendingChips)} pend
                          </span>
                          {player.burnedChips > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[#F87171] font-semibold shrink-0">
                              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>-{formatChips(player.burnedChips)}</span>
                            </span>
                          ) : clearedMin ? (
                            <span className="inline-flex items-center gap-1 text-[#22C55E] font-semibold shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>12k cleared</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#FBBF24] font-semibold shrink-0">
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>-{formatShortChips(shortfall)}</span>
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Expanded Locked / Settled Picks Only */}
                      {isExpanded && (
                        <div className="px-4 pb-3.5 pt-2.5 bg-[#09101E] border-t border-[#1C2A44] space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-[12px] font-mono text-[#A7B6CC]">
                            <span className="font-sans text-[#F4F7FB] font-semibold">
                              Locked and settled ({player.exposedPicks.length})
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#8093B0]">
                              <Lock className="w-3 h-3" aria-hidden="true" />
                              <span>{player.hiddenPregameCount} unstarted hidden</span>
                            </span>
                          </div>

                          {player.exposedPicks.length === 0 ? (
                            <div className="text-[12px] font-mono text-[#8093B0] py-1.5">
                              No locked or settled picks yet.
                            </div>
                          ) : (
                            <div className="divide-y divide-[#1C2A44]/80 border border-[#1C2A44] rounded-xl overflow-hidden bg-[#111B2E]">
                              {player.exposedPicks.map((pick) => {
                                const settled =
                                  pick.status === 'WON' ||
                                  pick.status === 'LOST' ||
                                  pick.status === 'PUSH';
                                return (
                                  <div
                                    key={pick.id}
                                    className="px-3 py-2.5 flex items-center justify-between gap-2 text-[13px]"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-semibold text-[#F4F7FB] truncate">
                                        {pick.selectionLabel}
                                      </div>
                                      <div className="text-[12px] font-mono text-[#8093B0]">
                                        {pick.league} · {pick.matchupLabel} · {getMarketLabel(pick.market)}
                                      </div>
                                    </div>
                                    <div className="text-right font-mono tabular-nums shrink-0">
                                      <div className="text-[13px] font-bold text-[#38BDF8]">
                                        {formatChips(pick.stake)}
                                      </div>
                                      <div
                                        className={`text-[12px] ${
                                          settled
                                            ? pick.netPnL > 0
                                              ? 'text-[#22C55E]'
                                              : pick.netPnL < 0
                                              ? 'text-[#F87171]'
                                              : 'text-[#DFB94E]'
                                            : 'text-emerald-300/90'
                                        }`}
                                      >
                                        {settled
                                          ? formatSignedChips(pick.netPnL)
                                          : `+${formatChips(pick.toWin)} (${formatAmericanOdds(pick.odds)})`}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
