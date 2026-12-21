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
    const avgRank =
      pastResults.length > 0
        ? (
            pastResults.reduce((sum, r) => sum + r.userRank, 0) /
            pastResults.length
          ).toFixed(1)
        : '--';
    return { totalPayout, cashes, avgRank };
  }, [pastResults]);

  return (
    <section aria-label="Tournament Leaderboard" className="space-y-3.5">
      {/* Live Field vs Past Results Sub-Tab Switcher */}
      <div
        role="tablist"
        aria-label="Standings view"
        className="grid grid-cols-2 gap-1 p-1 bg-[#131E33] border border-[#1E2E4A] rounded-xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'LIVE'}
          onClick={() => setViewMode('LIVE')}
          className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            viewMode === 'LIVE'
              ? 'bg-[#D4AF37] text-[#0A1120] font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Live Field ({leaderboard.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'PAST'}
          onClick={() => setViewMode('PAST')}
          className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            viewMode === 'PAST'
              ? 'bg-[#D4AF37] text-[#0A1120] font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Past Results ({pastResults.length})
        </button>
      </div>

      {viewMode === 'PAST' ? (
        <div className="space-y-3.5">
          {/* Lifetime / Historical Summary Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl p-2.5">
              <div className="text-[10px] font-mono text-slate-400">Slates</div>
              <div className="mt-0.5 font-mono text-lg font-extrabold text-white tabular-nums leading-tight">
                {pastResults.length}
              </div>
              <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                {pastStats.cashes} cashed
              </div>
            </div>

            <div className="bg-[#131E33] border border-[#22C55E]/35 rounded-xl p-2.5">
              <div className="text-[10px] font-mono text-slate-400">
                {isFreeToPlay ? 'Best Finish' : 'Total Won'}
              </div>
              <div className="mt-0.5 font-mono text-lg font-extrabold text-[#22C55E] tabular-nums leading-tight">
                {isFreeToPlay
                  ? pastResults.length > 0
                    ? `#${Math.min(...pastResults.map((r) => r.userRank))}`
                    : '--'
                  : formatUsd(pastStats.totalPayout)}
              </div>
              <div className="text-[10px] font-mono text-emerald-300/80 tabular-nums">
                {isFreeToPlay ? 'Free-to-Play' : `Top ${PAID_SPOTS} paid`}
              </div>
            </div>

            <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl p-2.5">
              <div className="text-[10px] font-mono text-slate-400">Avg Finish</div>
              <div className="mt-0.5 font-mono text-lg font-extrabold text-[#D4AF37] tabular-nums leading-tight">
                #{pastStats.avgRank}
              </div>
              <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                of 15 field
              </div>
            </div>
          </div>

          {/* Expandable Past Contest Cards */}
          {pastResults.length === 0 ? (
            <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-200">No past contests yet</p>
              <p className="text-xs text-slate-400">
                Settled daily slates will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pastResults.map((contest) => {
                const isExpanded = expandedPastId === contest.id;
                const cashed = contest.userPayout > 0;
                const netFromStart = contest.userFinalStack - STARTING_STACK;

                return (
                  <div
                    key={contest.id}
                    className={`bg-[#131E33] border rounded-xl overflow-hidden ${
                      cashed ? 'border-[#22C55E]/35' : 'border-[#1E2E4A]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedPastId(isExpanded ? null : contest.id)}
                      aria-expanded={isExpanded}
                      className="w-full p-3.5 text-left hover:bg-white/[0.02] transition-colors space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
                            <Calendar className="w-3 h-3 text-[#38BDF8]" aria-hidden="true" />
                            <span>{contest.dateLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{contest.totalPlayers} entries</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {contest.entryFeeCents > 0
                                ? `${formatUsd(contest.prizePool)} pool`
                                : 'Free-to-Play'}
                            </span>
                          </div>
                          <div className="font-display text-base font-bold text-white leading-tight mt-0.5 truncate">
                            {contest.title}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="text-right font-mono tabular-nums">
                            <div
                              className={`text-sm font-extrabold leading-tight ${
                                cashed || contest.userRank === 1
                                  ? 'text-[#22C55E]'
                                  : 'text-slate-300'
                              }`}
                            >
                              {contest.entryFeeCents > 0
                                ? cashed
                                  ? formatUsd(contest.userPayout)
                                  : '$0'
                                : formatShortChips(contest.userFinalStack)}
                            </div>
                            <div className="text-[10px] text-[#D4AF37] font-semibold">
                              #{contest.userRank} finish
                            </div>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-1 border-t border-[#1E2E4A]/70">
                        <span className="text-slate-300">
                          Stack <strong className="text-white">{formatChips(contest.userFinalStack)}</strong>{' '}
                          <span className={netFromStart >= 0 ? 'text-[#22C55E]' : 'text-rose-400'}>
                            ({formatSignedChips(netFromStart)})
                          </span>
                        </span>
                        <span className="text-slate-400">
                          {contest.userRecord}
                          {contest.userBurnedChips > 0 && (
                            <span className="ml-1.5 text-rose-400 font-semibold">
                              -{formatShortChips(contest.userBurnedChips)} burn
                            </span>
                          )}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-3.5 pb-3 pt-2 bg-[#0A1120] border-t border-[#1E2E4A]/70 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase tracking-wide pb-0.5">
                          <span>Final Standings</span>
                          <span>Stack · Payout</span>
                        </div>
                        {contest.topStandings.map((row) => (
                          <div
                            key={`${contest.id}-${row.rank}-${row.handle}`}
                            className={`px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 text-xs ${
                              row.isHuman
                                ? 'bg-[#D4AF37]/10 border-[#D4AF37]/45'
                                : 'bg-[#131E33] border-[#1E2E4A]'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-5 font-mono text-[11px] font-bold text-slate-400 text-center shrink-0">
                                {row.rank === 1 ? (
                                  <Crown className="w-3.5 h-3.5 text-[#D4AF37] mx-auto" aria-label="1st place" />
                                ) : (
                                  `#${row.rank}`
                                )}
                              </span>
                              <div
                                className="w-6 h-6 rounded-md flex items-center justify-center font-mono text-[9px] font-bold text-[#0A1120] shrink-0"
                                style={{ backgroundColor: row.accentColor }}
                              >
                                {row.initials}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-white truncate">
                                  {row.handle}{' '}
                                  {row.isHuman && (
                                    <span className="text-[10px] font-mono text-[#D4AF37]">(You)</span>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono text-slate-400">
                                  {row.record}
                                  {row.burnedChips > 0 && (
                                    <span className="ml-1 text-rose-400">
                                      -{formatShortChips(row.burnedChips)} burn
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums shrink-0">
                              <div className="text-xs font-bold text-white">
                                {formatChips(row.finalStack)}
                              </div>
                              <div
                                className={`text-[10px] font-semibold ${
                                  row.payoutAmount > 0 ? 'text-[#22C55E]' : 'text-slate-500'
                                }`}
                              >
                                {row.payoutAmount > 0 ? formatUsd(row.payoutAmount) : '--'}
                              </div>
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
      ) : (
        <>
          {/* Post-Slate Final Recap Banner */}
          {isSettled ? (
            <div
              className={`rounded-2xl p-4 border space-y-3 ${
                userRow.inTheMoney
                  ? 'bg-[#131E33] border-[#22C55E]/50'
                  : 'bg-[#131E33] border-[#243656]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#D4AF37]">
                    <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Final Slate Recap</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white leading-tight">
                    #{userRow.rank} Finish{' '}
                    <span className="text-sm font-mono font-normal text-slate-400">
                      of {leaderboard.length}
                    </span>
                  </h2>
                </div>

                <div
                  className={`px-3 py-1.5 rounded-xl border text-right shrink-0 ${
                    userRow.inTheMoney
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/40'
                      : 'bg-[#0D1628] border-[#1E2E4A]'
                  }`}
                >
                  <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400">
                    {isFreeToPlay ? 'Final Stack' : 'Payout'}
                  </div>
                  <div
                    className={`font-mono text-base font-extrabold tabular-nums leading-tight ${
                      isFreeToPlay || userRow.inTheMoney ? 'text-[#22C55E]' : 'text-slate-400'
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

              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs pt-2 border-t border-[#1E2E4A]">
                <div>
                  <div className="text-[10px] text-slate-400">Net Stack</div>
                  <div
                    className={`font-bold ${
                      userNetFromStart > 0
                        ? 'text-[#22C55E]'
                        : userNetFromStart < 0
                        ? 'text-rose-400'
                        : 'text-white'
                    }`}
                  >
                    {formatSignedChips(userNetFromStart)}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] text-slate-400">Record</div>
                  <div className="font-bold text-white">
                    {userRow.player.wins}-{userRow.player.losses}
                    {userRow.player.pushes > 0 ? `-${userRow.player.pushes}` : ''}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400">Burned</div>
                  <div
                    className={`font-bold ${
                      userRow.player.burnedChips > 0 ? 'text-rose-400' : 'text-[#22C55E]'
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
                  className="w-full min-h-[40px] rounded-xl bg-[#0D1628] border border-[#243656] hover:border-[#D4AF37]/50 text-slate-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play Fresh 20K Slate</span>
                </button>
              )}
            </div>
          ) : (
            /* Live Your Standings & Sweat Summary Strip */
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#131E33] border border-[#D4AF37]/35 rounded-xl p-2.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>Rank</span>
                  {userRow.rankDelta > 0 ? (
                    <span className="text-[#22C55E] font-bold">▲{userRow.rankDelta}</span>
                  ) : userRow.rankDelta < 0 ? (
                    <span className="text-rose-400 font-bold">▼{Math.abs(userRow.rankDelta)}</span>
                  ) : null}
                </div>
                <div className="mt-0.5 font-display text-xl font-bold text-[#D4AF37] tabular-nums leading-tight">
                  #{userRow.rank}
                  <span className="text-[11px] font-mono font-normal text-slate-400">
                    /{leaderboard.length}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-400 tabular-nums truncate">
                  {isFreeToPlay
                    ? 'Free-to-Play'
                    : userRow.inTheMoney
                    ? `${formatUsd(userRow.payoutAmount)} proj`
                    : `-${formatShortChips(userRow.gapToBubble)} ITM`}
                </div>
              </div>

              <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl p-2.5">
                <div className="text-[10px] font-mono text-slate-400">Max Stack</div>
                <div className="mt-0.5 font-mono text-base font-extrabold text-[#38BDF8] tabular-nums leading-tight">
                  {formatShortChips(userRow.maxPotentialStack)}
                </div>
                <div className="text-[10px] font-mono text-slate-400 tabular-nums truncate">
                  {userRow.sweatCount} sweat ·{' '}
                  <span className={userRow.aliveToWin ? 'text-[#22C55E]' : 'text-slate-500'}>
                    {userRow.aliveToWin ? 'Alive' : 'Chasing'}
                  </span>
                </div>
              </div>

              <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl p-2.5">
                <div className="text-[10px] font-mono text-slate-400">Leader</div>
                <div className="mt-0.5 font-mono text-base font-extrabold text-white tabular-nums leading-tight">
                  {formatShortChips(leaderRow.totalStack)}
                </div>
                <div className="text-[10px] font-mono text-[#22C55E] tabular-nums truncate">
                  {clearedCount}/{leaderboard.length} cleared
                </div>
              </div>
            </div>
          )}

          {/* Sort Pills */}
          <div className="flex items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Sort leaderboard"
              className="grid grid-cols-4 gap-1 p-1 bg-[#131E33] border border-[#1E2E4A] rounded-xl flex-1"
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
                    className={`min-h-[32px] px-2 text-[11px] font-mono font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#D4AF37] text-[#0A1120] font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expandable 15-Player Standings */}
          <div className="bg-[#131E33] border border-[#1E2E4A] rounded-xl overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[#0F182A] border-b border-[#1E2E4A] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold tracking-wide text-white uppercase truncate">
                  {isFreeToPlay
                    ? `Free-to-Play Field · ${leaderboard.length} Entries`
                    : `${formatUsd(PRIZE_POOL)} Field · Top ${PAID_SPOTS} Paid`}
                </h2>
              </div>
              <span className="text-[10px] font-mono text-slate-400 shrink-0">
                Tap for picks
              </span>
            </div>

            <div className="divide-y divide-[#1E2E4A]">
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
                      <div className="px-3.5 py-1.5 bg-[#0A1120] border-y border-dashed border-[#22C55E]/40 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#22C55E]">
                        <span>▲ Top {PAID_SPOTS} In The Money</span>
                        <span className="text-slate-500">Bubble Line</span>
                      </div>
                    )}

                    <div className={player.isHuman ? 'bg-[#D4AF37]/[0.07]' : ''}>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : player.id)}
                        aria-expanded={isExpanded}
                        className="w-full p-3 text-left hover:bg-white/[0.02] transition-colors space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 flex flex-col items-center justify-center font-mono leading-none shrink-0">
                              {rank === 1 ? (
                                <Crown className="w-4 h-4 text-[#D4AF37]" aria-label="Rank 1" />
                              ) : (
                                <span
                                  className={`text-xs font-bold tabular-nums ${
                                    inTheMoney ? 'text-[#22C55E]' : 'text-slate-400'
                                  }`}
                                >
                                  #{rank}
                                </span>
                              )}
                              {rankDelta > 0 ? (
                                <span className="mt-0.5 inline-flex items-center text-[9px] font-bold text-[#22C55E] tabular-nums">
                                  <TrendingUp className="w-2.5 h-2.5 mr-0.5" aria-hidden="true" />
                                  {rankDelta}
                                </span>
                              ) : rankDelta < 0 ? (
                                <span className="mt-0.5 inline-flex items-center text-[9px] font-bold text-rose-400 tabular-nums">
                                  <TrendingDown className="w-2.5 h-2.5 mr-0.5" aria-hidden="true" />
                                  {Math.abs(rankDelta)}
                                </span>
                              ) : null}
                            </div>

                            <div
                              className="w-7 h-7 rounded-lg flex items-center justify-center font-mono text-[10px] font-bold text-[#0A1120] shrink-0"
                              style={{ backgroundColor: player.accentColor }}
                            >
                              {player.initials}
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                                <span className="truncate">{player.handle}</span>
                                {player.isHuman && (
                                  <span className="text-[10px] font-mono text-[#D4AF37] shrink-0">
                                    (You)
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 tabular-nums">
                                {inTheMoney && (
                                  <span className="text-[#22C55E] font-bold">
                                    {formatUsd(payoutAmount)}
                                  </span>
                                )}
                                {inTheMoney && <span aria-hidden="true">·</span>}
                                <span>
                                  {winPercent === null ? '--' : `${winPercent}%`} win
                                </span>
                                {!isSettled && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className={aliveToWin ? 'text-[#38BDF8]' : 'text-slate-500'}>
                                      {sweatCount} live
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <div className="text-right font-mono tabular-nums">
                              <div className="text-sm font-bold text-white leading-tight">
                                {formatChips(totalStack)}
                              </div>
                              <div className="text-[10px] text-[#38BDF8] leading-tight">
                                Max {formatShortChips(maxPotentialStack)}
                              </div>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 text-slate-400 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                        </div>

                        {/* Wagered + 12k Clearance / Burn Status */}
                        <div className="pl-9 flex items-center justify-between text-[10px] font-mono tabular-nums">
                          <span className="text-slate-400">
                            Wagered <strong className="text-slate-200">{formatChips(player.totalWagered)}</strong>
                            <span className="mx-1.5 text-slate-600">·</span>
                            {formatShortChips(player.availableChips)}/{formatShortChips(player.pendingChips)} pend
                          </span>
                          {player.burnedChips > 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-rose-400 font-semibold shrink-0">
                              <Flame className="w-3 h-3" aria-hidden="true" />
                              <span>-{formatChips(player.burnedChips)}</span>
                            </span>
                          ) : clearedMin ? (
                            <span className="inline-flex items-center gap-0.5 text-[#22C55E] font-semibold shrink-0">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              <span>12k OK</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-amber-300 font-semibold shrink-0">
                              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                              <span>-{formatShortChips(shortfall)}</span>
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Expanded Locked / Settled Picks Only */}
                      {isExpanded && (
                        <div className="px-3.5 pb-3 pt-1 bg-[#0A1120] border-t border-[#1E2E4A]/70 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 pt-1">
                            <span className="text-slate-200 font-semibold">
                              Locked / Settled ({player.exposedPicks.length})
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" aria-hidden="true" />
                              <span>{player.hiddenPregameCount} unstarted hidden</span>
                            </span>
                          </div>

                          {player.exposedPicks.length === 0 ? (
                            <div className="text-[11px] font-mono text-slate-500 py-1.5">
                              No locked or settled picks yet.
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              {player.exposedPicks.map((pick) => {
                                const settled =
                                  pick.status === 'WON' ||
                                  pick.status === 'LOST' ||
                                  pick.status === 'PUSH';
                                return (
                                  <div
                                    key={pick.id}
                                    className="px-2.5 py-2 rounded-lg bg-[#131E33] border border-[#1E2E4A] flex items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-semibold text-white truncate">
                                        {pick.selectionLabel}
                                      </div>
                                      <div className="text-[10px] font-mono text-slate-400">
                                        {pick.league} · {pick.matchupLabel} · {getMarketLabel(pick.market)}
                                      </div>
                                    </div>
                                    <div className="text-right font-mono tabular-nums shrink-0">
                                      <div className="text-xs font-bold text-[#38BDF8]">
                                        {formatChips(pick.stake)}
                                      </div>
                                      <div
                                        className={`text-[10px] ${
                                          settled
                                            ? pick.netPnL > 0
                                              ? 'text-[#22C55E]'
                                              : pick.netPnL < 0
                                              ? 'text-rose-400'
                                              : 'text-[#D4AF37]'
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
