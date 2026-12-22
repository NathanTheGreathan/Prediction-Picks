import React, { useMemo } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Pause,
  Play,
  TrendingDown,
  TrendingUp,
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
      .slice(0, 5);
  }, [allExposedPicks, fieldEntryCountByGame, games, openGameHeatByGame]);

  return (
    <div className="space-y-3">
      {/* 1. Flat Utilitarian Tournament Status Block */}
      <section
        aria-label="Daily 20K status"
        className="bg-[#141519] border-b lg:border border-[#272932] lg:rounded-md overflow-hidden"
      >
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h1 className="font-broadcast text-[28px] font-bold tracking-[0.01em] leading-[1.08] text-[#F5F6F8]">
                {canEnterContest
                  ? 'Join today’s slate'
                  : isSettled
                  ? `Finished #${userRow.rank} of ${totalPlayers}`
                  : isCleared
                  ? 'Ready for tip-off'
                  : `${formatChips(shortfall)} short of ${formatShortChips(minDeployment)} minimum`}
              </h1>
              <p className="text-[13px] text-[#9A9EA8] leading-snug max-w-[56ch]">
                {canEnterContest
                  ? 'Start with 20,000 chips on market-fair odds and compete against the live field.'
                  : isSettled
                  ? isFreeToPlay
                    ? `Final stack: ${formatChips(userRow.totalStack)} chips${userRow.player.burnedChips > 0 ? ` (${formatChips(userRow.player.burnedChips)} burned)` : ''}.`
                    : userRow.inTheMoney
                    ? `In the money: ${formatUsd(userRow.payoutAmount)} with ${formatChips(userRow.totalStack)} chips.`
                    : `Missed top-${PAID_SPOTS} payout bubble${userRow.player.burnedChips > 0 ? ` (${formatChips(userRow.player.burnedChips)} burned)` : ''}.`
                  : isCleared
                  ? 'Minimum deployment cleared. Static 1k–3k sizing remains open on unstarted games.'
                  : 'Unbet shortfall below 12,000 burns at final tip-off. Static 1k–3k sizing.'}
              </p>
            </div>

            {isSettled && !isFreeToPlay && userRow.inTheMoney && (
              <div className="px-2.5 py-1.5 rounded-md bg-[#1C1E24] border border-[#22C55E]/60 text-right shrink-0">
                <div className="text-[11px] text-[#9A9EA8]">Payout</div>
                <div className="font-broadcast text-[20px] font-bold text-[#22C55E] tabular-nums leading-none">
                  {formatUsd(userRow.payoutAmount)}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#272932]">
            <div className="flex items-center gap-2 text-[12px] text-[#9A9EA8] tabular-nums">
              <span className="text-[#E5C158] font-semibold">
                {isFreeToPlay ? 'Free-to-play · Chips only' : `Paid · Top ${PAID_SPOTS} paid`}
              </span>
              <span className="text-[#3A3D4A]" aria-hidden="true">·</span>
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
                  className="flex-1 sm:flex-initial h-10 px-4 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-60 text-[#0B0C0E] font-bold text-[13px] inline-flex items-center justify-center gap-1.5 transition-[background-color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E5C158]"
                >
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
                className={`flex-1 sm:flex-initial h-10 px-4 rounded-md font-bold text-[13px] inline-flex items-center justify-center gap-1.5 transition-[background-color,border-color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37] ${
                  canEnterContest
                    ? 'bg-[#1C1E24] hover:bg-[#23262F] border border-[#272932] text-[#F5F6F8]'
                    : 'bg-[#D4AF37] hover:bg-[#E5C158] text-[#0B0C0E]'
                }`}
              >
                <span>
                  {isSettled
                    ? 'Final standings'
                    : openCount > 0
                    ? 'Browse lines'
                    : 'View my slip'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Hairline-Divided Standings Snapshot Strip */}
        <div className="grid grid-cols-2 divide-x divide-[#272932] border-t border-[#272932] bg-[#101114]">
          <button
            type="button"
            onClick={onGoToStandings}
            className="px-4 py-3 text-left hover:bg-[#191B21] transition-[background-color] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-[#9A9EA8]">
              <span>Your rank</span>
              {userRow.rankDelta > 0 ? (
                <span className="inline-flex items-center gap-0.5 text-[#22C55E] font-semibold tabular-nums">
                  <TrendingUp className="w-3 h-3" aria-hidden="true" />+{userRow.rankDelta}
                </span>
              ) : userRow.rankDelta < 0 ? (
                <span className="inline-flex items-center gap-0.5 text-[#EF4444] font-semibold tabular-nums">
                  <TrendingDown className="w-3 h-3" aria-hidden="true" />
                  {userRow.rankDelta}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1 tabular-nums">
              <span
                className={`font-broadcast text-[24px] font-bold leading-none ${
                  userRow.rank === 1 ? 'text-[#D4AF37]' : 'text-[#F5F6F8]'
                }`}
              >
                #{userRow.rank}
              </span>
              <span className="text-[12px] text-[#9A9EA8]">/ {totalPlayers}</span>
            </div>
            <div className="mt-1 text-[11px] text-[#9A9EA8] tabular-nums truncate">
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
            className="px-4 py-3 text-left hover:bg-[#191B21] transition-[background-color] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#9A9EA8]">
              <span>Leader</span>
              <span className="text-[#E5C158] font-semibold truncate">
                {isFreeToPlay ? 'Free-to-play' : formatUsd(leaderRow.payoutAmount)}
              </span>
            </div>
            <div className="mt-0.5 text-[16px] font-bold text-[#F5F6F8] truncate leading-tight">
              {leaderRow.player.handle}
            </div>
            <div className="mt-1 text-[11px] text-[#9A9EA8] tabular-nums truncate">
              <strong className="text-[#F5F6F8]">{formatChips(leaderRow.totalStack)}</strong> ·{' '}
              {clearedCount}/{totalPlayers} cleared
            </div>
          </button>
        </div>
      </section>

      {/* 2. Most Action Matchups */}
      {mostActionItems.length > 0 && (
        <section
          aria-label="Most action"
          className="bg-[#141519] border-y lg:border border-[#272932] lg:rounded-md overflow-hidden"
        >
          <div className="px-3.5 py-2.5 border-b border-[#272932] flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-bold text-[#F5F6F8]">Most action</h2>
            <button
              type="button"
              onClick={onGoToFeed}
              className="text-[12px] font-semibold text-[#E5C158] hover:text-[#F5F6F8] transition-[color] duration-150"
            >
              All heat
            </button>
          </div>

          <div className="divide-y divide-[#272932]">
            {mostActionItems.map((item) => {
              const { game, totalActionChips, hottestLabel, hottestPct, leftPct, metaRight, isLocked } = item;
              const [awayP, awayS] = getTeamColors(game.league, game.away.fullName, game.away.abbr);
              const [homeP, homeS] = getTeamColors(game.league, game.home.fullName, game.home.abbr);

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onOpenExposure(game)}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-[#191B21] transition-[background-color] duration-150 space-y-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <TeamSportIcon league={game.league} teamName={game.away.fullName} abbr={game.away.abbr} primaryColor={awayP} secondaryColor={awayS} size={18} />
                        <TeamSportIcon league={game.league} teamName={game.home.fullName} abbr={game.home.abbr} primaryColor={homeP} secondaryColor={homeS} size={18} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#F5F6F8] tabular-nums truncate">
                          {isLocked && game.score
                            ? `${game.away.abbr} ${game.score.away} - ${game.home.abbr} ${game.score.home}`
                            : `${game.away.abbr} @ ${game.home.abbr}`}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#9A9EA8] tabular-nums">
                          {game.status === 'LIVE' ? (
                            <span className="inline-flex items-center gap-1 text-[#22C55E] font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-live-beacon" aria-hidden="true" />
                              Live
                            </span>
                          ) : game.status === 'FINAL' ? (
                            <span className="font-semibold text-[#D2D5DD]">Final</span>
                          ) : (
                            <span className="font-semibold text-[#D2D5DD]">{game.league}</span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{isLocked ? game.liveNote : game.startTimeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{metaRight}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                      <div className="text-right">
                        <div className="text-[13px] font-bold text-[#E5C158]">
                          {formatCompactFlow(totalActionChips)}
                        </div>
                        <div className="text-[11px] text-[#9A9EA8]">action</div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-[#6E727D]" aria-hidden="true" />
                    </div>
                  </div>

                  {/* Neutral Platinum vs VIP Gold Split Bar */}
                  <div className="space-y-1">
                    <div className="h-1 w-full overflow-hidden flex bg-[#0B0C0E]">
                      <div
                        className="h-full bg-[#8E94A0] transition-[width] duration-200 ease-snappy"
                        style={{ width: `${leftPct}%` }}
                      />
                      <div
                        className="h-full bg-[#D4AF37] transition-[width] duration-200 ease-snappy"
                        style={{ width: `${Math.max(0, 100 - leftPct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-[#9A9EA8] truncate">
                        Hot side: <strong className="text-[#F5F6F8] font-semibold">{hottestLabel}</strong>
                      </span>
                      <span className="text-[#E5C158] font-semibold shrink-0 ml-2">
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

      {/* 3. Mobile Anonymous Tape Preview */}
      <section
        aria-label="Anonymous live bet feed preview"
        className="lg:hidden bg-[#141519] border-y border-[#272932] overflow-hidden"
      >
        <div className="px-3.5 py-2.5 border-b border-[#272932] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isFeedPaused ? 'bg-[#6E727D]' : 'bg-[#22C55E] animate-live-beacon'
              }`}
              aria-hidden="true"
            />
            <h2 className="text-[13px] font-bold text-[#F5F6F8] truncate">
              Anonymous tape
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleFeedPause}
              aria-label={isFeedPaused ? 'Resume feed' : 'Pause feed'}
              className="h-6 px-2 rounded border border-[#272932] bg-[#1C1E24] text-[11px] font-medium text-[#F5F6F8] inline-flex items-center gap-1"
            >
              {isFeedPaused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
              <span>{isFeedPaused ? 'Paused' : 'Live'}</span>
            </button>
            <button
              type="button"
              onClick={onGoToFeed}
              className="text-[12px] font-semibold text-[#E5C158]"
            >
              Full tape
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#272932]">
          {liveFeed.length === 0 ? (
            <div className="px-3.5 py-6 text-center text-[12px] text-[#9A9EA8]">
              Anonymous order flow appears here as wagers are placed.
            </div>
          ) : (
            liveFeed.slice(0, 4).map((entry) => (
              <div
                key={entry.id}
                className={`px-3.5 py-2 flex items-center justify-between gap-2 ${
                  entry.isUserJustPlaced ? 'bg-[#D4AF37]/[0.1]' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#F5F6F8] truncate">
                    {entry.sideLabel}
                  </div>
                  <div className="text-[11px] text-[#9A9EA8] tabular-nums">
                    {entry.league} · {entry.gameShort} · {entry.timestamp}
                  </div>
                </div>
                <div className="text-right tabular-nums shrink-0">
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
      </section>
    </div>
  );
};
