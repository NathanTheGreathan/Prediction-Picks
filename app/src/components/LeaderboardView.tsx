import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Flame,
  Lock,
  RotateCcw,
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
  { id: 'WAGERED', label: 'Deployed' },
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
    <section
      aria-label="Tournament leaderboard"
      className="bg-[#141519] border-b lg:border border-[#272932] lg:rounded-md overflow-hidden"
    >
      {/* Underlined Primary View Tabs */}
      <div
        role="tablist"
        aria-label="Standings view"
        className="grid grid-cols-2 border-b border-[#272932] bg-[#141519]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'LIVE'}
          onClick={() => setViewMode('LIVE')}
          className={`h-10 px-3 text-[13px] font-semibold border-b-2 transition-[color,border-color] duration-150 ease-snappy whitespace-nowrap ${
            viewMode === 'LIVE'
              ? 'border-[#D4AF37] text-[#F5F6F8]'
              : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
          }`}
        >
          Live field ({leaderboard.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'PAST'}
          onClick={() => setViewMode('PAST')}
          className={`h-10 px-3 text-[13px] font-semibold border-b-2 transition-[color,border-color] duration-150 ease-snappy whitespace-nowrap ${
            viewMode === 'PAST'
              ? 'border-[#D4AF37] text-[#F5F6F8]'
              : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
          }`}
        >
          Past results ({pastResults.length})
        </button>
      </div>

      {viewMode === 'PAST' ? (
        <div>
          {/* Historical Summary Bar */}
          <div className="grid grid-cols-3 divide-x divide-[#272932] border-b border-[#272932] bg-[#101114] tabular-nums">
            <div className="px-3 py-2.5">
              <div className="text-[11px] text-[#9A9EA8]">Slates</div>
              <div className="font-broadcast text-[22px] font-bold text-[#F5F6F8] leading-tight">
                {pastResults.length}
              </div>
            </div>
            <div className="px-3 py-2.5">
              <div className="text-[11px] text-[#9A9EA8]">
                {isFreeToPlay ? 'Best finish' : 'Total won'}
              </div>
              <div className="font-broadcast text-[22px] font-bold text-[#E5C158] leading-tight">
                {isFreeToPlay ? pastStats.bestRank : formatUsd(pastStats.totalPayout)}
              </div>
            </div>
            <div className="px-3 py-2.5">
              <div className="text-[11px] text-[#9A9EA8]">Avg finish</div>
              <div className="font-broadcast text-[22px] font-bold text-[#F5F6F8] leading-tight">
                {pastStats.avgRank === '--' ? '--' : `#${pastStats.avgRank}`}
              </div>
            </div>
          </div>

          {pastResults.length === 0 ? (
            <div className="p-8 text-center space-y-1">
              <p className="text-[14px] font-semibold text-[#F5F6F8]">No past contests yet</p>
              <p className="text-[12px] text-[#9A9EA8]">
                Settled daily slates appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#272932]">
              {pastResults.map((contest) => {
                const isExpanded = expandedPastId === contest.id;
                const isPastFree = contest.entryFeeCents === 0;
                const cashed = !isPastFree && contest.userPayout > 0;
                const netFromStart = contest.userFinalStack - STARTING_STACK;

                return (
                  <div key={contest.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedPastId(isExpanded ? null : contest.id)}
                      aria-expanded={isExpanded}
                      className="w-full px-3.5 py-3 text-left hover:bg-[#191B21] transition-[background-color] duration-150 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#9A9EA8] tabular-nums">
                            {contest.dateLabel} · {contest.totalPlayers} entries ·{' '}
                            {!isPastFree ? `${formatUsd(contest.prizePool)} pool` : 'Free-to-play'}
                          </div>
                          <div className="text-[14px] font-bold text-[#F5F6F8] truncate">
                            {contest.title}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 tabular-nums">
                          <div className="text-right">
                            <div
                              className={`font-broadcast text-[18px] font-bold leading-none ${
                                contest.userRank === 0
                                  ? 'text-[#9A9EA8]'
                                  : cashed || contest.userRank === 1
                                  ? 'text-[#E5C158]'
                                  : 'text-[#F5F6F8]'
                              }`}
                            >
                              {contest.userRank === 0
                                ? '--'
                                : !isPastFree
                                ? cashed
                                  ? formatUsd(contest.userPayout)
                                  : '$0'
                                : formatShortChips(contest.userFinalStack)}
                            </div>
                            <div className="text-[11px] text-[#9A9EA8]">
                              {contest.userRank > 0 ? `#${contest.userRank} finish` : 'Not entered'}
                            </div>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-[#6E727D] transition-transform duration-150 ease-snappy ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      {contest.userRank > 0 ? (
                        <div className="flex items-center justify-between text-[11px] tabular-nums text-[#9A9EA8]">
                          <span>
                            Stack <strong className="text-[#F5F6F8]">{formatChips(contest.userFinalStack)}</strong>{' '}
                            <span className={netFromStart >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                              ({formatSignedChips(netFromStart)})
                            </span>
                          </span>
                          <span>
                            {contest.userRecord}
                            {contest.userBurnedChips > 0 && (
                              <span className="ml-1.5 text-[#EF4444] font-semibold">
                                -{formatShortChips(contest.userBurnedChips)} burn
                              </span>
                            )}
                          </span>
                        </div>
                      ) : contest.topStandings[0] ? (
                        <div className="flex items-center justify-between text-[11px] tabular-nums text-[#9A9EA8]">
                          <span>
                            1st <strong className="text-[#E5C158]">{contest.topStandings[0].handle}</strong>
                          </span>
                          <span className="text-[#F5F6F8] font-semibold">
                            {formatChips(contest.topStandings[0].finalStack)} chips
                          </span>
                        </div>
                      ) : null}
                    </button>

                    {isExpanded && (
                      <div className="bg-[#0B0C0E] border-t border-[#272932] divide-y divide-[#20222A]">
                        <div className="px-3.5 py-1.5 flex items-center justify-between text-[11px] font-semibold text-[#9A9EA8]">
                          <span>Final standings</span>
                          <span>{isPastFree ? 'Final stack' : 'Stack · Payout'}</span>
                        </div>
                        {contest.topStandings.map((row) => (
                          <div
                            key={`${contest.id}-${row.rank}-${row.handle}`}
                            className={`px-3.5 py-2 flex items-center justify-between gap-2 text-[12px] tabular-nums ${
                              row.isHuman ? 'bg-[#D4AF37]/[0.1]' : ''
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-6 font-broadcast text-[16px] font-bold shrink-0 ${
                                  row.rank === 1 ? 'text-[#D4AF37]' : 'text-[#9A9EA8]'
                                }`}
                              >
                                {row.rank}
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-[#F5F6F8] truncate">
                                  {row.handle}
                                  {row.isHuman && (
                                    <span className="ml-1 text-[11px] text-[#E5C158]">(You)</span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#9A9EA8]">
                                  {row.record}
                                  {row.burnedChips > 0 && (
                                    <span className="ml-1 text-[#EF4444]">
                                      -{formatShortChips(row.burnedChips)} burn
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-bold text-[#F5F6F8]">
                                {formatChips(row.finalStack)}
                              </div>
                              {!isPastFree && (
                                <div
                                  className={`text-[11px] font-semibold ${
                                    row.payoutAmount > 0 ? 'text-[#22C55E]' : 'text-[#6E727D]'
                                  }`}
                                >
                                  {row.payoutAmount > 0 ? formatUsd(row.payoutAmount) : '--'}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : leaderboard.length === 0 || !userRow || !leaderRow ? (
        <div className="p-8 text-center space-y-1.5">
          <p className="text-[14px] font-semibold text-[#F5F6F8]">No entries yet</p>
          <p className="text-[12px] text-[#9A9EA8]">
            Enter today’s {isFreeToPlay ? 'free-to-play ' : ''}slate to claim your 20,000-chip stack.
          </p>
        </div>
      ) : (
        <div>
          {/* Compact Top Summary Strip */}
          {isSettled ? (
            <div className="p-3.5 border-b border-[#272932] bg-[#101114] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-[#E5C158] font-semibold">Final slate recap</div>
                  <div className="font-broadcast text-[24px] font-bold text-[#F5F6F8] leading-tight tabular-nums">
                    #{userRow.rank}{' '}
                    <span className="font-sans text-[12px] font-normal text-[#9A9EA8]">
                      of {leaderboard.length}
                    </span>
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-[11px] text-[#9A9EA8]">
                    {isFreeToPlay ? 'Final stack' : 'Payout'}
                  </div>
                  <div className="font-broadcast text-[22px] font-bold text-[#E5C158] leading-tight">
                    {isFreeToPlay
                      ? formatChips(userRow.totalStack)
                      : userRow.inTheMoney
                      ? formatUsd(userRow.payoutAmount)
                      : '$0'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#272932] text-[12px] tabular-nums">
                <div>
                  <span className="text-[#9A9EA8]">Net </span>
                  <strong className={userNetFromStart >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                    {formatSignedChips(userNetFromStart)}
                  </strong>
                </div>
                <div className="text-center">
                  <span className="text-[#9A9EA8]">Rec </span>
                  <strong className="text-[#F5F6F8]">
                    {userRow.player.wins}-{userRow.player.losses}
                    {userRow.player.pushes > 0 ? `-${userRow.player.pushes}` : ''}
                  </strong>
                </div>
                <div className="text-right">
                  <span className="text-[#9A9EA8]">Burn </span>
                  <strong className={userRow.player.burnedChips > 0 ? 'text-[#EF4444]' : 'text-[#F5F6F8]'}>
                    {userRow.player.burnedChips > 0 ? `-${formatShortChips(userRow.player.burnedChips)}` : '0'}
                  </strong>
                </div>
              </div>

              {onResetDemo && (
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="w-full h-9 rounded-md bg-[#1C1E24] border border-[#272932] hover:border-[#D4AF37] text-[#F5F6F8] text-[12px] font-semibold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play fresh 20K slate</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 divide-x divide-[#272932] border-b border-[#272932] bg-[#101114] tabular-nums">
              <div className="px-3 py-2.5">
                <div className="text-[11px] text-[#9A9EA8]">Your rank</div>
                <div className="font-broadcast text-[22px] font-bold text-[#E5C158] leading-tight">
                  #{userRow.rank}
                  <span className="font-sans text-[11px] font-normal text-[#9A9EA8]">
                    /{leaderboard.length}
                  </span>
                </div>
              </div>
              <div className="px-3 py-2.5">
                <div className="text-[11px] text-[#9A9EA8]">Max stack</div>
                <div className="font-broadcast text-[22px] font-bold text-[#F5F6F8] leading-tight">
                  {formatShortChips(userRow.maxPotentialStack)}
                </div>
              </div>
              <div className="px-3 py-2.5">
                <div className="text-[11px] text-[#9A9EA8]">Leader</div>
                <div className="font-broadcast text-[22px] font-bold text-[#F5F6F8] leading-tight">
                  {formatShortChips(leaderRow.totalStack)}
                  <span className="ml-1 font-sans text-[11px] font-normal text-[#9A9EA8]">
                    ({clearedCount} ok)
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Sort Bar + Field Title */}
          <div className="px-3 py-2 border-b border-[#272932] bg-[#141519] flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[12px] font-semibold text-[#9A9EA8]">
              {isFreeToPlay
                ? `Free-to-play · ${leaderboard.length} entries`
                : `${formatUsd(PRIZE_POOL)} pool · Top ${PAID_SPOTS} paid`}
            </span>

            <div
              role="tablist"
              aria-label="Sort leaderboard"
              className="inline-flex items-center gap-1"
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
                    className={`h-7 px-2 text-[11px] font-semibold border-b-2 transition-[color,border-color] duration-150 ${
                      active
                        ? 'border-[#D4AF37] text-[#F5F6F8]'
                        : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dense DFS Standings Table Header */}
          <div className="grid grid-cols-[34px_minmax(0,1fr)_52px_88px] gap-2 items-center px-3 h-7 bg-[#0B0C0E] border-b border-[#272932] text-[11px] font-semibold text-[#9A9EA8]">
            <span>Rk</span>
            <span>Player / 12k status</span>
            <span className="text-right">Win %</span>
            <span className="text-right">Stack</span>
          </div>

          {/* Dense Scannable DFS Contest Rows */}
          <div className="divide-y divide-[#272932]">
            {sortedRows.map((row, idx) => {
              const {
                player,
                rank,
                totalStack,
                maxPotentialStack,
                payoutAmount,
                inTheMoney,
                winPercent,
                clearedMin,
                shortfall,
              } = row;
              const isExpanded = expandedId === player.id;
              const showBubbleDivider = !isFreeToPlay && sortBy === 'RANK' && idx === PAID_SPOTS;

              return (
                <React.Fragment key={player.id}>
                  {showBubbleDivider && (
                    <div className="px-3 py-1 bg-[#0B0C0E] border-y border-[#D4AF37]/40 flex items-center justify-between text-[11px] font-semibold text-[#E5C158]">
                      <span>Top {PAID_SPOTS} in the money</span>
                      <span className="text-[#9A9EA8]">Bubble line</span>
                    </div>
                  )}

                  <div className={player.isHuman ? 'bg-[#D4AF37]/[0.08] border-l-2 border-l-[#D4AF37]' : ''}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : player.id)}
                      aria-expanded={isExpanded}
                      className="w-full grid grid-cols-[34px_minmax(0,1fr)_52px_88px] gap-2 items-center px-3 py-2.5 text-left hover:bg-[#191B21] transition-[background-color] duration-150 tabular-nums focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
                    >
                      {/* Rank */}
                      <span
                        className={`font-broadcast text-[18px] font-bold leading-none ${
                          rank === 1
                            ? 'text-[#D4AF37]'
                            : inTheMoney
                            ? 'text-[#22C55E]'
                            : 'text-[#9A9EA8]'
                        }`}
                      >
                        {rank}
                      </span>

                      {/* Handle + Wagered / 12k Status */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#F5F6F8]">
                          <span className="truncate">{player.handle}</span>
                          {player.isHuman && (
                            <span className="text-[10px] font-bold text-[#E5C158] shrink-0">
                              You
                            </span>
                          )}
                          {inTheMoney && (
                            <span className="text-[11px] font-semibold text-[#22C55E] shrink-0">
                              {formatUsd(payoutAmount)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#9A9EA8] truncate">
                          <span>{formatShortChips(player.totalWagered)} used</span>
                          <span aria-hidden="true">·</span>
                          {player.burnedChips > 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-[#EF4444] font-semibold">
                              <Flame className="w-3 h-3" aria-hidden="true" />
                              -{formatShortChips(player.burnedChips)}
                            </span>
                          ) : clearedMin ? (
                            <span className="inline-flex items-center gap-0.5 text-[#E5C158] font-semibold">
                              <Check className="w-3 h-3" aria-hidden="true" />
                              12k ok
                            </span>
                          ) : (
                            <span className="text-[#9A9EA8]">-{formatShortChips(shortfall)}</span>
                          )}
                        </div>
                      </div>

                      {/* Win % */}
                      <div className="text-right text-[12px] font-medium text-[#9A9EA8]">
                        {winPercent === null ? '—' : `${winPercent}%`}
                      </div>

                      {/* Total Stack + Max */}
                      <div className="flex items-center justify-end gap-1">
                        <div className="text-right">
                          <div className="font-broadcast text-[18px] font-bold text-[#F5F6F8] leading-none">
                            {formatChips(totalStack)}
                          </div>
                          <div className="text-[10px] text-[#9A9EA8] mt-0.5">
                            Max {formatShortChips(maxPotentialStack)}
                          </div>
                        </div>
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-[#6E727D] shrink-0 transition-transform duration-150 ease-snappy ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </button>

                    {/* Expanded Locked / Settled Picks */}
                    {isExpanded && (
                      <div className="px-3.5 pb-3 pt-2 bg-[#0B0C0E] border-t border-[#272932] space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#9A9EA8]">
                          <span className="font-semibold text-[#F5F6F8]">
                            Revealed picks ({player.exposedPicks.length})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>{player.hiddenPregameCount} unstarted hidden</span>
                          </span>
                        </div>

                        {player.exposedPicks.length === 0 ? (
                          <div className="text-[12px] text-[#6E727D] py-1">
                            No locked or settled picks yet.
                          </div>
                        ) : (
                          <div className="border border-[#272932] rounded-md divide-y divide-[#272932] bg-[#141519]">
                            {player.exposedPicks.map((pick) => {
                              const settled =
                                pick.status === 'WON' ||
                                pick.status === 'LOST' ||
                                pick.status === 'PUSH';
                              return (
                                <div
                                  key={pick.id}
                                  className="px-3 py-2 flex items-center justify-between gap-2 text-[12px] tabular-nums"
                                >
                                  <div className="min-w-0">
                                    <div className="font-semibold text-[#F5F6F8] truncate">
                                      {pick.selectionLabel}
                                    </div>
                                    <div className="text-[11px] text-[#9A9EA8]">
                                      {pick.league} · {pick.matchupLabel} · {getMarketLabel(pick.market)}
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <div className="font-bold text-[#F5F6F8]">
                                      {formatChips(pick.stake)}
                                    </div>
                                    <div
                                      className={`text-[11px] font-semibold ${
                                        settled
                                          ? pick.netPnL > 0
                                            ? 'text-[#22C55E]'
                                            : pick.netPnL < 0
                                            ? 'text-[#EF4444]'
                                            : 'text-[#E5C158]'
                                          : 'text-[#9A9EA8]'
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
      )}
    </section>
  );
};
