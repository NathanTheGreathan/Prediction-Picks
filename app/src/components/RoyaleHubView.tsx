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
  nextUpcomingGame,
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
    <div className="space-y-3.5">
      {/* 1. What To Do Next (Tournament Hero Card) */}
      <section
        aria-label="Daily 20K Status"
        className={`rounded-2xl p-4 space-y-3 border ${
          isSettled && userRow.inTheMoney
            ? 'bg-[#131E33] border-[#22C55E]/50'
            : 'bg-[#131E33] border-[#D4AF37]/40'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
          <span className="font-semibold uppercase tracking-wider text-[#D4AF37]">
            {isFreeToPlay ? 'Free-to-Play · Chips Only' : `Paid Contest · Top ${PAID_SPOTS} Paid`}
          </span>
          <span className="text-slate-400 tabular-nums">
            {isSettled ? 'FINAL' : `${openCount} Open · ${lockedGames.length} Live`}
          </span>
        </div>

        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h1 className="font-display text-2xl font-bold leading-tight text-white">
              {canEnterContest
                ? 'Join Today’s Slate'
                : isSettled
                ? `Finished #${userRow.rank} of ${totalPlayers}`
                : isCleared
                ? 'Ready for Tip-Off'
                : `${formatChips(shortfall)} Short of ${formatShortChips(minDeployment)}`}
            </h1>
            <p className="text-xs text-slate-300 leading-snug">
              {canEnterContest
                ? 'Start with 20,000 chips on live market-fair odds. Compete against the field.'
                : isSettled
                ? isFreeToPlay
                  ? `Final stack: ${formatChips(userRow.totalStack)} chips${userRow.player.burnedChips > 0 ? ` (${formatChips(userRow.player.burnedChips)} burned)` : ''}.`
                  : userRow.inTheMoney
                  ? `In the money — ${formatUsd(userRow.payoutAmount)} finish with ${formatChips(userRow.totalStack)} chips.`
                  : `Missed top-${PAID_SPOTS} payout bubble${userRow.player.burnedChips > 0 ? ` (${formatChips(userRow.player.burnedChips)} burned)` : ''}.`
                : isCleared
                ? `Safe from burn. Static 1k–3k sizing across remaining open lines.`
                : `Unbet shortfall burns at final tip-off.`}
            </p>
          </div>

          {isSettled && !isFreeToPlay && userRow.inTheMoney && (
            <div className="px-2.5 py-1.5 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-right shrink-0">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300">
                Payout
              </div>
              <div className="font-mono text-base font-extrabold text-[#22C55E] tabular-nums leading-tight">
                {formatUsd(userRow.payoutAmount)}
              </div>
            </div>
          )}
        </div>

        <div className={`grid gap-2 ${canEnterContest ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {canEnterContest && onEnterContest && (
            <button
              type="button"
              disabled={enteringContest}
              onClick={onEnterContest}
              className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-60 active:scale-[0.98] text-[#0A1120] font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{enteringContest ? 'Entering...' : 'Enter Contest'}</span>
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
            className={`min-h-[46px] px-3.5 py-2.5 rounded-xl active:scale-[0.98] font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
              canEnterContest
                ? 'bg-[#0D1628] hover:bg-[#17243D] border border-[#243656] text-slate-100'
                : 'bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A1120]'
            }`}
          >
            {isSettled ? (
              <>
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Final Standings</span>
              </>
            ) : (
              <>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{openCount > 0 ? 'Browse Lines' : 'View My Slip'}</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* 2. Current Standing */}
      <section aria-label="Standings Snapshot" className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onGoToStandings}
          className="bg-[#131E33] border border-[#D4AF37]/35 hover:border-[#D4AF37]/70 rounded-xl p-3 text-left transition-colors space-y-1 active:scale-[0.99]"
        >
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wide text-[#D4AF37]">
            <span>Rank &amp; Max</span>
            {userRow.rankDelta > 0 ? (
              <span className="inline-flex items-center gap-0.5 text-[#22C55E] font-bold">
                <TrendingUp className="w-3 h-3" aria-hidden="true" />
                +{userRow.rankDelta}
              </span>
            ) : userRow.rankDelta < 0 ? (
              <span className="inline-flex items-center gap-0.5 text-rose-400 font-bold">
                <TrendingDown className="w-3 h-3" aria-hidden="true" />
                {userRow.rankDelta}
              </span>
            ) : userRow.rank === 1 ? (
              <Crown className="w-3.5 h-3.5" aria-hidden="true" />
            ) : null}
          </div>
          <div className="font-mono text-lg font-extrabold text-white tabular-nums leading-none">
            #{userRow.rank}
            <span className="ml-1.5 text-[11px] font-semibold text-slate-400">
              /{totalPlayers}
            </span>
          </div>
          <div className="font-mono text-[10px] text-[#38BDF8] tabular-nums truncate">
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
          className="bg-[#10192B] border border-[#1E2E4A] hover:border-[#38BDF8]/40 rounded-xl p-3 text-left transition-colors space-y-1 active:scale-[0.99]"
        >
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wide text-slate-400">
            <span>Leader</span>
            <span className="text-[#22C55E] font-bold">
              {isFreeToPlay ? 'Free-to-Play' : formatUsd(leaderRow.payoutAmount)}
            </span>
          </div>
          <div className="font-display text-base font-bold text-white truncate leading-tight">
            {leaderRow.player.handle}
          </div>
          <div className="font-mono text-[10px] text-slate-400 tabular-nums truncate">
            <strong className="text-slate-200">{formatChips(leaderRow.totalStack)}</strong> ·{' '}
            {clearedCount}/{totalPlayers} safe
          </div>
        </button>
      </section>

      {/* 3. Games & Lines With Most Action */}
      {mostActionItems.length > 0 && (
        <section aria-label="Most Action" className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="inline-flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-wider text-white">
              <Flame className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
              <span>Most Action</span>
            </h2>
            <button
              type="button"
              onClick={onGoToFeed}
              className="text-[10px] font-mono text-[#38BDF8] hover:text-sky-300"
            >
              All Heat →
            </button>
          </div>

          <div className="space-y-2">
            {mostActionItems.map((item) => {
              const { game, totalActionChips, hottestLabel, hottestPct, leftPct, metaRight, isLocked } = item;
              const [awayP, awayS] = getTeamColors(game.league, game.away.fullName, game.away.abbr);
              const [homeP, homeS] = getTeamColors(game.league, game.home.fullName, game.home.abbr);

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onOpenExposure(game)}
                  className="w-full bg-[#131E33] border border-[#1E2E4A] hover:border-[#38BDF8]/60 rounded-xl px-3 py-2.5 text-left transition-colors active:scale-[0.99] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center -space-x-1.5 shrink-0">
                        <TeamSportIcon league={game.league} teamName={game.away.fullName} primaryColor={awayP} secondaryColor={awayS} size={18} />
                        <TeamSportIcon league={game.league} teamName={game.home.fullName} primaryColor={homeP} secondaryColor={homeS} size={18} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white font-mono tabular-nums truncate">
                          {isLocked && game.score
                            ? `${game.away.abbr} ${game.score.away} – ${game.home.abbr} ${game.score.home}`
                            : `${game.away.abbr} @ ${game.home.abbr}`}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 tabular-nums">
                          {game.status === 'LIVE' ? (
                            <span className="inline-flex items-center gap-1 text-[#22C55E] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                              <span>LIVE</span>
                            </span>
                          ) : game.status === 'FINAL' ? (
                            <span className="font-bold text-slate-300">FINAL</span>
                          ) : (
                            <span className="text-[#38BDF8] font-semibold">{game.league}</span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{isLocked ? game.liveNote : game.startTimeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{metaRight}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 font-mono tabular-nums">
                      <div className="text-right">
                        <div className="text-xs font-bold text-[#D4AF37]">
                          {formatCompactFlow(totalActionChips)}
                        </div>
                        <div className="text-[9px] text-slate-400 uppercase tracking-wide">
                          action
                        </div>
                      </div>
                      {isLocked ? (
                        <BarChart3 className="w-3.5 h-3.5 text-[#38BDF8] ml-0.5" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      )}
                    </div>
                  </div>

                  {/* Hottest Line & Anonymous Split Bar */}
                  <div className="space-y-1">
                    <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-[#0A1120]">
                      <div
                        className="h-full bg-[#38BDF8] transition-all duration-300"
                        style={{ width: `${leftPct}%` }}
                      />
                      <div
                        className="h-full bg-[#D4AF37] transition-all duration-300"
                        style={{ width: `${Math.max(0, 100 - leftPct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                      <span className="text-slate-300 truncate">
                        Hot side: <strong className="text-white">{hottestLabel}</strong>
                      </span>
                      <span className="text-[#38BDF8] font-bold shrink-0 ml-2">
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

      {/* 4. Anonymous Tape Preview */}
      <section aria-label="Anonymous Live Bet Feed Preview" className="bg-[#131E33] border border-[#1E2E4A] rounded-xl overflow-hidden">
        <div className="px-3 py-2 bg-[#0F182A] border-b border-[#1E2E4A] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Radio
              className={`w-3.5 h-3.5 shrink-0 ${isFeedPaused ? 'text-slate-500' : 'text-[#22C55E]'}`}
              aria-hidden="true"
            />
            <span className="font-display text-sm font-bold uppercase tracking-wide text-white leading-none truncate">
              Anonymous Tape
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleFeedPause}
              aria-label={isFeedPaused ? 'Resume feed' : 'Pause feed'}
              className="h-7 px-2 rounded-md border border-[#243656] bg-[#131E33] text-[10px] font-mono text-slate-300 hover:text-white inline-flex items-center gap-1"
            >
              {isFeedPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{isFeedPaused ? 'Paused' : 'Live'}</span>
            </button>
            <button
              type="button"
              onClick={onGoToFeed}
              className="h-7 px-2 rounded-md text-[11px] font-semibold text-[#38BDF8] hover:text-sky-300 whitespace-nowrap"
            >
              Full Tape
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#1E2E4A]/70">
          {liveFeed.slice(0, 3).map((entry) => (
            <div
              key={entry.id}
              className={`px-3 py-2 flex items-center justify-between gap-2 ${
                entry.isUserJustPlaced ? 'bg-[#D4AF37]/10' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {entry.sideLabel}
                </div>
                <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                  {entry.league} · {entry.gameShort} · {entry.timestamp}
                </div>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <div className={`text-xs font-bold ${entry.isUserJustPlaced ? 'text-[#D4AF37]' : entry.chips >= 3000 ? 'text-[#22C55E]' : 'text-white'}`}>
                  {formatChips(entry.chips)}
                </div>
                <div className="text-[10px] text-slate-400">
                  {formatAmericanOdds(entry.odds)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
