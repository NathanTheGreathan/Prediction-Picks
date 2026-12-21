import React, { useMemo } from 'react';
import {
  ArrowRight,
  BarChart3,
  ChevronRight,
  Crown,
  Flame,
  Pause,
  Play,
  Radio,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  computeGameExposure,
  formatAmericanOdds,
  formatChips,
  formatCompactFlow,
  formatShortChips,
  formatUsd,
  MIN_DEPLOYMENT,
  PAID_SPOTS,
} from '../engine/bettingEngine';
import {
  Game,
  LeaderboardRow,
  League,
  LiveFeedEntry,
  OpenGameHeatSummary,
  PlacedPick,
} from '../types/wager';
import { getTeamColors } from '../utils/teamColors';
import { TeamSportIcon } from './TeamSportIcon';

interface RoyaleHubViewProps {
  games: Game[];
  nextUpcomingGame: Game | null;
  liveFeed: LiveFeedEntry[];
  openGameHeatByGame: Record<string, OpenGameHeatSummary>;
  allExposedPicks: PlacedPick[];
  isFeedPaused: boolean;
  onToggleFeedPause: () => void;
  userRow: LeaderboardRow;
  leaderRow: LeaderboardRow;
  totalPlayers: number;
  clearedCount: number;
  isSettled: boolean;
  entryFeeCents?: number;
  minDeployment?: number;
  canEnterContest?: boolean;
  enteringContest?: boolean;
  onEnterContest?: () => void;
  fieldEntryCountByGame: Record<string, number>;
  onGoToBoard: (league?: League | 'ALL') => void;
  onGoToFeed: () => void;
  onGoToMySlip: () => void;
  onGoToStandings: () => void;
  onOpenExposure: (game: Game) => void;
}

interface ActionBoardItem {
  game: Game;
  totalActionChips: number;
  hottestLabel: string;
  hottestPct: number;
  leftPct: number;
  metaRight: string;
  isLocked: boolean;
}

export const RoyaleHubView: React.FC<RoyaleHubViewProps> = ({
  games,
  liveFeed,
  openGameHeatByGame,
  allExposedPicks,
  isFeedPaused,
  onToggleFeedPause,
  userRow,
  leaderRow,
  totalPlayers,
  clearedCount,
  isSettled,
  entryFeeCents = 0,
  minDeployment = MIN_DEPLOYMENT,
  canEnterContest = false,
  enteringContest = false,
  onEnterContest,
  fieldEntryCountByGame,
  onGoToBoard,
  onGoToFeed,
  onGoToMySlip,
  onGoToStandings,
  onOpenExposure,
}) => {
  const isFreeToPlay = entryFeeCents === 0;
  const lockedGames = games.filter((g) => g.status !== 'UPCOMING');
  const openCount = games.filter((g) => g.status === 'UPCOMING').length;
  const wagered = userRow.player.totalWagered;
  const isCleared = wagered >= minDeployment;
  const shortfall = Math.max(0, minDeployment - wagered);

  // Rank games across the slate by highest total chip action
  const mostActionItems = useMemo<ActionBoardItem[]>(() => {
    return games
      .map((game): ActionBoardItem => {
        if (game.status === 'UPCOMING') {
          const heat = openGameHeatByGame[game.id];
          const hasAction = Boolean(heat && heat.totalChips > 0);
          const spread = heat?.markets[0];
          const sideA = spread?.sides[0];
          const sideB = spread?.sides[1];
          const hottestSide = !hasAction
            ? { label: 'No action yet', pct: 0 }
            : sideA && sideB
            ? sideA.pct >= sideB.pct
              ? sideA
              : sideB
            : { label: heat?.headlineSide ?? 'No action yet', pct: heat?.headlinePct ?? 0 };

          return {
            game,
            totalActionChips: heat?.totalChips ?? 0,
            hottestLabel: hottestSide.label,
            hottestPct: hottestSide.pct,
            leftPct: hasAction ? sideA?.pct ?? 50 : 50,
            metaRight: 'Open line',
            isLocked: false,
          };
        }

        const exposures = computeGameExposure(game, allExposedPicks);
        const totalChips = exposures.reduce((sum, m) => sum + m.totalChips, 0);
        const count = fieldEntryCountByGame[game.id] ?? 0;

        let hottestLabel = 'Even split';
        let hottestPct = 50;
        let leftPct = 50;

        for (const m of exposures) {
          if (m.totalEntries === 0) continue;
          const [a, b] = m.sides;
          const top = a.chipPct >= b.chipPct ? a : b;
          if (top.chipPct > hottestPct || (hottestLabel === 'Even split' && top.chipPct >= 50)) {
            hottestPct = top.chipPct;
            hottestLabel = top.label;
            leftPct = a.chipPct;
          }
        }

        return {
          game,
          totalActionChips: totalChips,
          hottestLabel,
          hottestPct,
          leftPct,
          metaRight: `${count} revealed`,
          isLocked: true,
        };
      })
      .sort((a, b) => b.totalActionChips - a.totalActionChips)
      .slice(0, 4);
  }, [allExposedPicks, fieldEntryCountByGame, games, openGameHeatByGame]);

  return (
    <div className="space-y-4">
      {/* 1. App-First Tournament Status & Command Strip (No eyebrow kicker) */}
      <section
        aria-label="Daily 20K status"
        className={`rounded-2xl p-4 sm:p-5 space-y-4 border surface-elevated ${
          isSettled && userRow.inTheMoney
            ? 'bg-[#111B2E] border-[#22C55E]/45'
            : 'bg-[#111B2E] border-[#DFB94E]/35'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-[-0.025em] leading-[1.15] text-[#F4F7FB]">
              {canEnterContest
                ? 'Join today’s slate'
                : isSettled
                ? `Finished #${userRow.rank} of ${totalPlayers}`
                : isCleared
                ? 'Ready for tip-off'
                : `${formatChips(shortfall)} short of ${formatShortChips(minDeployment)} minimum`}
            </h1>
            <p className="text-[13px] sm:text-[14px] text-[#A7B6CC] leading-snug max-w-[54ch]">
              {canEnterContest
                ? 'Start with 20,000 chips on market-fair odds and compete against the live field.'
                : isSettled
                ? isFreeToPlay
                  ? `Final stack: ${formatChips(userRow.totalStack)} chips${userRow.player.burnedChips > 0 ? ` (${formatChips(userRow.player.burnedChips)} burned)` : ''}.`
                  : userRow.inTheMoney
                  ? `In the money: ${formatUsd(userRow.payoutAmount)} finish with ${formatChips(userRow.totalStack)} chips.`
                  : `Missed top-${PAID_SPOTS} payout bubble${userRow.player.burnedChips > 0 ? ` (${formatChips(userRow.player.burnedChips)} burned)` : ''}.`
                : isCleared
                ? 'Minimum deployment cleared. Static 1k to 3k sizing remains open across unstarted games.'
                : 'Unbet shortfall below 12,000 burns at final tip-off. Place 1k to 3k wagers on open lines.'}
            </p>
          </div>

          {isSettled && !isFreeToPlay && userRow.inTheMoney && (
            <div className="px-3 py-2 rounded-xl bg-[#22C55E]/14 border border-[#22C55E]/40 text-right shrink-0">
              <div className="text-[12px] font-medium text-emerald-300">Payout</div>
              <div className="font-mono text-[18px] font-bold text-[#22C55E] tabular-nums leading-tight">
                {formatUsd(userRow.payoutAmount)}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1 border-t border-[#1C2A44]/80 text-[13px]">
          <div className="flex items-center gap-2 font-mono text-[12px] text-[#A7B6CC] tabular-nums">
            <span className="text-[#DFB94E] font-semibold">
              {isFreeToPlay ? 'Free-to-play · Chips only' : `Paid contest · Top ${PAID_SPOTS} paid`}
            </span>
            <span className="text-[#314569]" aria-hidden="true">·</span>
            <span>
              {isSettled ? 'Final' : `${openCount} open · ${lockedGames.length} locked`}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {canEnterContest && onEnterContest && (
              <button
                type="button"
                disabled={enteringContest}
                onClick={onEnterContest}
                className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2.5 rounded-xl bg-[#DFB94E] hover:bg-[#EACA6B] disabled:opacity-60 active:scale-[0.98] text-[#070B14] font-bold text-[13px] inline-flex items-center justify-center gap-1.5 transition-[background-color,transform] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EACA6B]"
              >
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{enteringContest ? 'Entering...' : 'Enter contest'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                isSettled
                  ? onGoToStandings()
                  : openCount > 0
                  ? onGoToBoard('ALL')
                  : onGoToMySlip()
              }
              className={`flex-1 sm:flex-initial min-h-[44px] px-4 py-2.5 rounded-xl active:scale-[0.98] font-bold text-[13px] inline-flex items-center justify-center gap-1.5 transition-[background-color,border-color,transform] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E] ${
                canEnterContest
                  ? 'bg-[#09101E] hover:bg-[#15233C] border border-[#2A3E63] text-[#F4F7FB]'
                  : 'bg-[#DFB94E] hover:bg-[#EACA6B] text-[#070B14]'
              }`}
            >
              {isSettled ? (
                <>
                  <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Final standings</span>
                </>
              ) : (
                <>
                  <span>{openCount > 0 ? 'Browse live lines' : 'View my slip'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* 2. Unified Standings Snapshot Strip */}
      <section
        aria-label="Standings snapshot"
        className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl overflow-hidden grid grid-cols-2 divide-x divide-[#1C2A44] surface-elevated"
      >
        <button
          type="button"
          onClick={onGoToStandings}
          className="p-3.5 sm:p-4 text-left hover:bg-white/[0.025] transition-[background-color] duration-150 ease-snappy space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DFB94E]"
        >
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#DFB94E]">
            <span>Your rank</span>
            {userRow.rankDelta > 0 ? (
              <span className="inline-flex items-center gap-0.5 font-mono text-[#22C55E] font-bold">
                <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                +{userRow.rankDelta}
              </span>
            ) : userRow.rankDelta < 0 ? (
              <span className="inline-flex items-center gap-0.5 font-mono text-[#F87171] font-bold">
                <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                {userRow.rankDelta}
              </span>
            ) : userRow.rank === 1 ? (
              <Crown className="w-4 h-4" aria-hidden="true" />
            ) : null}
          </div>
          <div className="font-mono text-[20px] font-bold text-[#F4F7FB] tabular-nums leading-none">
            #{userRow.rank}
            <span className="ml-1 text-[13px] font-medium text-[#94A6C2]">
              / {totalPlayers}
            </span>
          </div>
          <div className="font-mono text-[12px] text-[#38BDF8] tabular-nums truncate">
            Max {formatShortChips(userRow.maxPotentialStack)} ·{' '}
            {isFreeToPlay
              ? `${formatShortChips(userRow.totalStack)} stack`
              : userRow.inTheMoney
              ? `${formatUsd(userRow.payoutAmount)} ITM`
              : `${formatShortChips(userRow.gapToBubble)} to #${PAID_SPOTS}`}
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToStandings}
          className="p-3.5 sm:p-4 text-left hover:bg-white/[0.025] transition-[background-color] duration-150 ease-snappy space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DFB94E]"
        >
          <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-[#A7B6CC]">
            <span>Leader</span>
            <span className="font-mono text-[#22C55E] font-semibold truncate">
              {isFreeToPlay ? 'Free-to-play' : formatUsd(leaderRow.payoutAmount)}
            </span>
          </div>
          <div className="text-[18px] font-bold tracking-[-0.015em] text-[#F4F7FB] truncate leading-tight">
            {leaderRow.player.handle}
          </div>
          <div className="font-mono text-[12px] text-[#A7B6CC] tabular-nums truncate">
            <strong className="text-[#F4F7FB]">{formatChips(leaderRow.totalStack)}</strong> ·{' '}
            {clearedCount}/{totalPlayers} cleared
          </div>
        </button>
      </section>

      {/* 3. Games & Lines With Most Action */}
      {mostActionItems.length > 0 && (
        <section
          aria-label="Most action"
          className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl overflow-hidden surface-elevated"
        >
          <div className="px-4 py-3 bg-[#0C1526] border-b border-[#1C2A44] flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-[15px] font-bold tracking-[-0.015em] text-[#F4F7FB]">
              <Flame className="w-4 h-4 text-[#DFB94E]" aria-hidden="true" />
              <span>Most action</span>
            </h2>
            <button
              type="button"
              onClick={onGoToFeed}
              className="text-[13px] font-semibold text-[#38BDF8] hover:text-sky-200 transition-[color] duration-150"
            >
              All heat
            </button>
          </div>

          <div className="divide-y divide-[#1C2A44]/85">
            {mostActionItems.map((item) => {
              const { game, totalActionChips, hottestLabel, hottestPct, leftPct, metaRight, isLocked } = item;
              const [awayP, awayS] = getTeamColors(game.league, game.away.fullName, game.away.abbr);
              const [homeP, homeS] = getTeamColors(game.league, game.home.fullName, game.home.abbr);

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onOpenExposure(game)}
                  className="w-full px-4 py-3 text-left hover:bg-white/[0.025] transition-[background-color] duration-150 ease-snappy space-y-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DFB94E]"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center -space-x-1.5 shrink-0">
                        <TeamSportIcon league={game.league} teamName={game.away.fullName} primaryColor={awayP} secondaryColor={awayS} size={20} />
                        <TeamSportIcon league={game.league} teamName={game.home.fullName} primaryColor={homeP} secondaryColor={homeS} size={20} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[#F4F7FB] font-mono tabular-nums truncate">
                          {isLocked && game.score
                            ? `${game.away.abbr} ${game.score.away} - ${game.home.abbr} ${game.score.home}`
                            : `${game.away.abbr} @ ${game.home.abbr}`}
                        </div>
                        <div className="flex items-center gap-1.5 text-[12px] font-mono text-[#A7B6CC] tabular-nums">
                          {game.status === 'LIVE' ? (
                            <span className="text-[#22C55E] font-semibold">Live</span>
                          ) : game.status === 'FINAL' ? (
                            <span className="font-semibold text-[#D8E2F0]">Final</span>
                          ) : (
                            <span className="text-[#38BDF8] font-semibold">{game.league}</span>
                          )}
                          <span className="text-[#314569]" aria-hidden="true">·</span>
                          <span>{isLocked ? game.liveNote : game.startTimeLabel}</span>
                          <span className="text-[#314569]" aria-hidden="true">·</span>
                          <span>{metaRight}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                      <div className="text-right">
                        <div className="text-[14px] font-bold text-[#DFB94E]">
                          {formatCompactFlow(totalActionChips)}
                        </div>
                        <div className="font-sans text-[12px] text-[#8093B0]">
                          action
                        </div>
                      </div>
                      {isLocked ? (
                        <BarChart3 className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#8093B0]" aria-hidden="true" />
                      )}
                    </div>
                  </div>

                  {/* Hottest Line & Anonymous Split Bar */}
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-[#070B14]">
                      <div
                        className="h-full bg-[#38BDF8] transition-[width] duration-[220ms] ease-snappy"
                        style={{ width: `${leftPct}%` }}
                      />
                      <div
                        className="h-full bg-[#DFB94E] transition-[width] duration-[220ms] ease-snappy"
                        style={{ width: `${Math.max(0, 100 - leftPct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[12px] font-mono tabular-nums">
                      <span className="font-sans text-[#A7B6CC] truncate">
                        Hot side: <strong className="text-[#F4F7FB] font-semibold">{hottestLabel}</strong>
                      </span>
                      <span className="text-[#38BDF8] font-semibold shrink-0 ml-2">
                        {hottestPct}% chips
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Anonymous Tape Preview (Mobile only; Desktop uses persistent right rail) */}
      <section
        aria-label="Anonymous live bet feed preview"
        className="lg:hidden bg-[#111B2E] border border-[#1C2A44] rounded-2xl overflow-hidden surface-elevated"
      >
        <div className="px-4 py-3 bg-[#0C1526] border-b border-[#1C2A44] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Radio
              className={`w-4 h-4 shrink-0 ${isFeedPaused ? 'text-[#8093B0]' : 'text-[#22C55E]'}`}
              aria-hidden="true"
            />
            <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#F4F7FB] leading-none truncate">
              Anonymous tape
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleFeedPause}
              aria-label={isFeedPaused ? 'Resume feed' : 'Pause feed'}
              className="h-8 px-2.5 rounded-lg border border-[#2A3E63] bg-[#09101E] text-[12px] font-mono text-[#D8E2F0] hover:text-white inline-flex items-center gap-1 transition-[border-color,color] duration-150 ease-snappy"
            >
              {isFeedPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{isFeedPaused ? 'Paused' : 'Live'}</span>
            </button>
            <button
              type="button"
              onClick={onGoToFeed}
              className="h-8 px-2 rounded-lg text-[13px] font-semibold text-[#38BDF8] hover:text-sky-200 whitespace-nowrap transition-[color] duration-150"
            >
              Full tape
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#1C2A44]/80">
          {liveFeed.length === 0 ? (
            <div className="px-4 py-6 text-center text-[13px] text-[#8093B0]">
              Anonymous order flow appears here as wagers are placed.
            </div>
          ) : (
            liveFeed.slice(0, 3).map((entry) => (
              <div
                key={entry.id}
                className={`px-4 py-2.5 flex items-center justify-between gap-2 ${
                  entry.isUserJustPlaced ? 'bg-[#DFB94E]/10' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#F4F7FB] truncate">
                    {entry.sideLabel}
                  </div>
                  <div className="text-[12px] font-mono text-[#8093B0] tabular-nums">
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
      </section>
    </div>
  );
};
