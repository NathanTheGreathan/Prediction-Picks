import {
  BetSlipItem,
  Game,
  LeaderboardRow,
  LeaderboardSort,
  LiveFeedEntry,
  MarketExposureSummary,
  MarketSideExposure,
  MarketType,
  OpenGameHeatSummary,
  OpenGameMarketHeat,
  PickStatus,
  PlacedPick,
  SelectionSide,
  TournamentPlayer,
} from '../types/wager';

export const STARTING_STACK = 20_000;
export const MIN_DEPLOYMENT = 12_000;
export const MIN_STAKE = 1_000;
export const MAX_STAKE = 3_000;
export const DEFAULT_STAKE = 2_000;
export const STAKE_STEP = 500;
export const QUICK_STAKES = [1_000, 2_000, 3_000] as const;

export const PAYOUT_TIERS = [420, 240, 160, 110, 70] as const;
export const PAID_SPOTS = PAYOUT_TIERS.length;
export const PRIZE_POOL = PAYOUT_TIERS.reduce((sum, v) => sum + v, 0);

export const CURRENT_USER_HANDLE = '@KornishCard';

export function isHumanPick(pick: PlacedPick): boolean {
  return pick.playerId === 'USER';
}

export function formatChips(chips: number): string {
  return Math.round(chips).toLocaleString('en-US');
}

export function formatShortChips(chips: number): string {
  if (Math.abs(chips) >= 1000 && chips % 1000 === 0) {
    return `${chips / 1000}k`;
  }
  return formatChips(chips);
}

export function formatCompactFlow(chips: number): string {
  if (Math.abs(chips) >= 1000) {
    const val = chips / 1000;
    return Number.isInteger(val) ? `${val}k` : `${val.toFixed(1)}k`;
  }
  return formatChips(chips);
}

export function formatUsd(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatSignedChips(chips: number): string {
  const rounded = Math.round(chips);
  if (rounded > 0) return `+${rounded.toLocaleString('en-US')}`;
  if (rounded < 0) return rounded.toLocaleString('en-US');
  return '0';
}

export function formatAmericanOdds(odds: number): string {
  return odds > 0 ? `+${odds}` : `${odds}`;
}

export function formatSpread(line: number): string {
  if (line === 0) return 'PK';
  return line > 0 ? `+${line}` : `${line}`;
}

/**
 * Exact implied probability from American odds.
 */
export function getImpliedProbability(odds: number): number {
  if (odds < 0) {
    const abs = Math.abs(odds);
    return abs / (abs + 100);
  }
  return 100 / (odds + 100);
}

/**
 * Exact tournament payout formula: chips / implied_prob.
 */
export function calculateTotalPayout(stake: number, odds: number): number {
  const impliedProb = getImpliedProbability(odds);
  return Math.round(stake / impliedProb);
}

export function calculateToWin(stake: number, odds: number): number {
  return Math.max(0, calculateTotalPayout(stake, odds) - stake);
}

export function getMarketKey(gameId: string, market: MarketType): string {
  return `${gameId}_${market}`;
}

export function getSelectionKey(
  gameId: string,
  market: MarketType,
  side: SelectionSide
): string {
  return `${gameId}_${market}_${side}`;
}

export function getMarketLabel(market: MarketType): string {
  if (market === 'SPREAD') return 'Spread';
  if (market === 'MONEYLINE') return 'Moneyline';
  return 'Total';
}

export function isValidStake(stake: number): boolean {
  return (
    Number.isFinite(stake) &&
    stake >= MIN_STAKE &&
    stake <= MAX_STAKE
  );
}

export function clampStake(raw: number, availableChips: number): number {
  const maxAllowed = Math.min(MAX_STAKE, availableChips);
  if (maxAllowed < MIN_STAKE) return 0;
  return Math.round(Math.min(maxAllowed, Math.max(MIN_STAKE, raw)));
}

export function getNowTimeString(includeSeconds = true): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
    hour12: false,
  });
}

export function getSelectionDetails(
  game: Game,
  market: MarketType,
  side: SelectionSide
): {
  odds: number;
  line?: number;
  selectionLabel: string;
  selectionTitle: string;
} {
  if (market === 'SPREAD') {
    const isAway = side === 'AWAY';
    const team = isAway ? game.away : game.home;
    const line = isAway ? game.odds.spread.awayLine : game.odds.spread.homeLine;
    const odds = isAway ? game.odds.spread.awayOdds : game.odds.spread.homeOdds;
    return {
      odds,
      line,
      selectionLabel: `${team.name} ${formatSpread(line)}`,
      selectionTitle: team.fullName,
    };
  }
  if (market === 'MONEYLINE') {
    const isAway = side === 'AWAY';
    const team = isAway ? game.away : game.home;
    const odds = isAway ? game.odds.moneyline.awayOdds : game.odds.moneyline.homeOdds;
    return {
      odds,
      selectionLabel: `${team.name} ML`,
      selectionTitle: team.fullName,
    };
  }
  const isOver = side === 'OVER';
  const line = game.odds.total.line;
  const odds = isOver ? game.odds.total.overOdds : game.odds.total.underOdds;
  const label = `${isOver ? 'Over' : 'Under'} ${line}`;
  return {
    odds,
    line,
    selectionLabel: label,
    selectionTitle: label,
  };
}

export function gradePickAgainstGame(pick: PlacedPick, game: Game): PlacedPick {
  if (game.status !== 'FINAL' || !game.score) {
    return pick;
  }

  const { away, home } = game.score;
  let status: PickStatus = pick.status;

  if (pick.market === 'SPREAD') {
    const line = pick.line ?? 0;
    const diff = pick.side === 'AWAY' ? away + line - home : home + line - away;
    if (diff > 0) status = 'WON';
    else if (diff < 0) status = 'LOST';
    else status = 'PUSH';
  } else if (pick.market === 'MONEYLINE') {
    if (away === home) {
      status = 'PUSH';
    } else if (pick.side === 'AWAY') {
      status = away > home ? 'WON' : 'LOST';
    } else {
      status = home > away ? 'WON' : 'LOST';
    }
  } else {
    const totalPoints = away + home;
    const line = pick.line ?? 0;
    if (totalPoints === line) {
      status = 'PUSH';
    } else if (pick.side === 'OVER') {
      status = totalPoints > line ? 'WON' : 'LOST';
    } else {
      status = totalPoints < line ? 'WON' : 'LOST';
    }
  }

  let netPnL = 0;
  if (status === 'WON') netPnL = pick.toWin;
  else if (status === 'LOST') netPnL = -pick.stake;

  return {
    ...pick,
    status,
    isGameLocked: true,
    netPnL: Math.round(netPnL),
    finalScoreLabel: `${game.away.abbr} ${away} - ${game.home.abbr} ${home}`,
  };
}

export interface SlipValidationResult {
  valid: boolean;
  error?: string;
  totalSlipStake: number;
  chipsRemainingAfterSlip: number;
}

export function validateBetSlip(
  slip: BetSlipItem[],
  placedPicks: PlacedPick[],
  games: Game[],
  availableChips: number
): SlipValidationResult {
  const totalSlipStake = slip.reduce((sum, item) => sum + item.stake, 0);
  const chipsRemainingAfterSlip = Math.max(0, availableChips - totalSlipStake);

  if (slip.length === 0) {
    return {
      valid: false,
      totalSlipStake: 0,
      chipsRemainingAfterSlip: availableChips,
    };
  }

  const existingMarketKeys = new Set(
    placedPicks.filter(isHumanPick).map((p) => getMarketKey(p.gameId, p.market))
  );
  const seenSlipMarkets = new Set<string>();

  for (const item of slip) {
    if (!isValidStake(item.stake)) {
      return {
        valid: false,
        error: `Each wager must be between ${formatChips(MIN_STAKE)} and ${formatChips(MAX_STAKE)} chips.`,
        totalSlipStake,
        chipsRemainingAfterSlip,
      };
    }

    const game = games.find((g) => g.id === item.gameId);
    if (!game || game.status !== 'UPCOMING') {
      return {
        valid: false,
        error: `${item.matchupLabel} is already live or final.`,
        totalSlipStake,
        chipsRemainingAfterSlip,
      };
    }

    const mKey = getMarketKey(item.gameId, item.market);
    if (existingMarketKeys.has(mKey)) {
      return {
        valid: false,
        error: `Anti-hedging: you already have a final wager on ${item.matchupLabel} ${getMarketLabel(item.market)}.`,
        totalSlipStake,
        chipsRemainingAfterSlip,
      };
    }
    if (seenSlipMarkets.has(mKey)) {
      return {
        valid: false,
        error: `Anti-hedging: pick only one side per market on ${item.matchupLabel}.`,
        totalSlipStake,
        chipsRemainingAfterSlip,
      };
    }
    seenSlipMarkets.add(mKey);
  }

  if (totalSlipStake > availableChips) {
    return {
      valid: false,
      error: `Slip total (${formatChips(totalSlipStake)}) exceeds available chips (${formatChips(availableChips)}).`,
      totalSlipStake,
      chipsRemainingAfterSlip,
    };
  }

  return {
    valid: true,
    totalSlipStake,
    chipsRemainingAfterSlip,
  };
}

function computePlayerMaxPotentialStack(
  player: TournamentPlayer,
  userActivePicks?: PlacedPick[]
): { maxPotentialStack: number; sweatCount: number } {
  if (player.pendingChips <= 0) {
    return {
      maxPotentialStack: Math.max(0, Math.round(player.availableChips)),
      sweatCount: 0,
    };
  }

  if (player.isHuman && userActivePicks) {
    const active = userActivePicks.filter(
      (p) => p.status === 'OPEN' || p.status === 'LOCKED'
    );
    const activePayout = active.reduce((sum, p) => sum + p.totalPayout, 0);
    return {
      maxPotentialStack: Math.round(player.availableChips + activePayout),
      sweatCount: active.length,
    };
  }

  const exposedActive = player.exposedPicks.filter(
    (p) => p.status === 'OPEN' || p.status === 'LOCKED'
  );
  const exposedStake = exposedActive.reduce((sum, p) => sum + p.stake, 0);
  const exposedPayout = exposedActive.reduce((sum, p) => sum + p.totalPayout, 0);
  const hiddenPendingStake = Math.max(0, player.pendingChips - exposedStake);
  // Sharp -105 average total payout multiplier is ~1.95x
  const hiddenEstPayout = hiddenPendingStake * 1.95;

  return {
    maxPotentialStack: Math.round(player.availableChips + exposedPayout + hiddenEstPayout),
    sweatCount: exposedActive.length + player.hiddenPregameCount,
  };
}

export function buildLeaderboard(
  players: TournamentPlayer[],
  previousRanks: Record<string, number> = {},
  userActivePicks?: PlacedPick[]
): LeaderboardRow[] {
  const rows: LeaderboardRow[] = players.map((player) => {
    const totalStack = Math.max(0, player.availableChips + player.pendingChips);
    const decided = player.wins + player.losses;
    const winPercent = decided > 0 ? Math.round((player.wins / decided) * 100) : null;
    const clearedMin = player.totalWagered >= MIN_DEPLOYMENT;
    const shortfall = Math.max(0, MIN_DEPLOYMENT - player.totalWagered);
    const { maxPotentialStack, sweatCount } = computePlayerMaxPotentialStack(
      player,
      userActivePicks
    );

    return {
      player,
      rank: 1,
      rankDelta: 0,
      totalStack,
      maxPotentialStack,
      payoutAmount: 0,
      inTheMoney: false,
      gapToLeader: 0,
      gapToBubble: 0,
      aliveToWin: true,
      sweatCount,
      winPercent,
      clearedMin,
      shortfall,
    };
  });

  rows.sort((a, b) => {
    if (b.totalStack !== a.totalStack) return b.totalStack - a.totalStack;
    if (b.player.totalWagered !== a.player.totalWagered) {
      return b.player.totalWagered - a.player.totalWagered;
    }
    return b.player.wins - a.player.wins;
  });

  const leaderStack = rows[0]?.totalStack ?? 0;
  const bubbleStack = rows[Math.min(PAID_SPOTS - 1, Math.max(0, rows.length - 1))]?.totalStack ?? 0;

  return rows.map((row, idx) => {
    const rank = idx + 1;
    const prevRank = previousRanks[row.player.id];
    const rankDelta = typeof prevRank === 'number' ? prevRank - rank : 0;
    const payoutAmount = idx < PAYOUT_TIERS.length ? PAYOUT_TIERS[idx] : 0;

    return {
      ...row,
      rank,
      rankDelta,
      payoutAmount,
      inTheMoney: rank <= PAID_SPOTS,
      gapToLeader: Math.max(0, leaderStack - row.totalStack),
      gapToBubble: Math.max(0, bubbleStack - row.totalStack),
      aliveToWin: row.maxPotentialStack >= leaderStack,
    };
  });
}

export function sortLeaderboard(
  rows: LeaderboardRow[],
  sortBy: LeaderboardSort
): LeaderboardRow[] {
  const copy = [...rows];
  if (sortBy === 'RANK') {
    return copy.sort((a, b) => a.rank - b.rank);
  }
  if (sortBy === 'MAX') {
    return copy.sort((a, b) => {
      if (b.maxPotentialStack !== a.maxPotentialStack) {
        return b.maxPotentialStack - a.maxPotentialStack;
      }
      return a.rank - b.rank;
    });
  }
  if (sortBy === 'WAGERED') {
    return copy.sort((a, b) => {
      if (b.player.totalWagered !== a.player.totalWagered) {
        return b.player.totalWagered - a.player.totalWagered;
      }
      return a.rank - b.rank;
    });
  }
  return copy.sort((a, b) => {
    const aWin = a.winPercent ?? -1;
    const bWin = b.winPercent ?? -1;
    if (bWin !== aWin) return bWin - aWin;
    return a.rank - b.rank;
  });
}

function hashFlowSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Computes anonymous aggregated market heat bars for open pregame games.
 * Combines live anonymous tape entries with deterministic baseline flow
 * so open games show rich split bars without exposing any usernames.
 */
export function computeOpenGameHeat(
  games: Game[],
  liveFeed: LiveFeedEntry[]
): OpenGameHeatSummary[] {
  const openGames = games.filter((g) => g.status === 'UPCOMING');

  return openGames.map((game) => {
    const matchupLabel = `${game.away.abbr} @ ${game.home.abbr}`;
    const gameFeed = liveFeed.filter((entry) => entry.gameShort === matchupLabel);

    const buildMarketHeat = (
      market: MarketType,
      title: string,
      sideALabel: string,
      sideBLabel: string
    ): OpenGameMarketHeat => {
      const seed = hashFlowSeed(`${game.id}:${market}`);
      // Deterministic baseline anonymous chip flow (rounded to 500s)
      let chipsA = (2 + (seed % 5)) * 1000 + ((seed >>> 4) % 2) * 500;
      let chipsB = (2 + ((seed >>> 7) % 5)) * 1000 + ((seed >>> 10) % 2) * 500;
      let betsCount = Math.round((chipsA + chipsB) / 2000);

      for (const entry of gameFeed) {
        if (entry.market !== market) continue;
        betsCount += 1;
        if (entry.sideLabel === sideALabel) {
          chipsA += entry.chips;
        } else if (entry.sideLabel === sideBLabel) {
          chipsB += entry.chips;
        } else if (
          market === 'TOTAL' &&
          entry.sideLabel.toLowerCase().startsWith('over')
        ) {
          chipsA += entry.chips;
        } else if (
          market === 'TOTAL' &&
          entry.sideLabel.toLowerCase().startsWith('under')
        ) {
          chipsB += entry.chips;
        } else if (entry.sideLabel.includes(game.away.name)) {
          chipsA += entry.chips;
        } else {
          chipsB += entry.chips;
        }
      }

      const totalChips = chipsA + chipsB;
      const pctA = totalChips > 0 ? Math.round((chipsA / totalChips) * 100) : 50;
      const pctB = Math.max(0, 100 - pctA);

      return {
        market,
        title,
        totalChips,
        betsCount,
        sides: [
          { label: sideALabel, chips: chipsA, pct: pctA },
          { label: sideBLabel, chips: chipsB, pct: pctB },
        ],
      };
    };

    const spread = buildMarketHeat(
      'SPREAD',
      'Spread',
      `${game.away.name} ${formatSpread(game.odds.spread.awayLine)}`,
      `${game.home.name} ${formatSpread(game.odds.spread.homeLine)}`
    );
    const total = buildMarketHeat(
      'TOTAL',
      'Total',
      `Over ${game.odds.total.line}`,
      `Under ${game.odds.total.line}`
    );
    const moneyline = buildMarketHeat(
      'MONEYLINE',
      'Moneyline',
      `${game.away.name} ML`,
      `${game.home.name} ML`
    );

    const markets = [spread, total, moneyline];
    const totalChips = markets.reduce((sum, m) => sum + m.totalChips, 0);
    const totalBets = markets.reduce((sum, m) => sum + m.betsCount, 0);

    // Find the hottest single side across all 3 markets for the compact headline
    let headlineSide = spread.sides[0].label;
    let headlinePct = spread.sides[0].pct;
    for (const m of markets) {
      for (const s of m.sides) {
        if (s.pct > headlinePct) {
          headlinePct = s.pct;
          headlineSide = s.label;
        }
      }
    }

    return {
      gameId: game.id,
      league: game.league,
      matchupLabel,
      startTimeLabel: game.startTimeLabel,
      totalChips,
      totalBets,
      headlineSide,
      headlinePct,
      spreadSplitPct: spread.sides[0].pct,
      markets,
    };
  });
}

export function computeGameExposure(
  game: Game,
  allExposedPicks: PlacedPick[]
): MarketExposureSummary[] {
  const gamePicks = allExposedPicks.filter((p) => p.gameId === game.id);

  const buildSide = (
    market: MarketType,
    side: SelectionSide,
    label: string,
    odds: number,
    marketEntries: number,
    marketChips: number
  ): MarketSideExposure => {
    const matching = gamePicks.filter((p) => p.market === market && p.side === side);
    const entries = matching.length;
    const chips = matching.reduce((sum, p) => sum + p.stake, 0);
    return {
      side,
      label,
      odds,
      entries,
      chips,
      entryPct: marketEntries > 0 ? Math.round((entries / marketEntries) * 100) : 50,
      chipPct: marketChips > 0 ? Math.round((chips / marketChips) * 100) : 50,
    };
  };

  const buildMarket = (
    market: MarketType,
    title: string,
    sideA: { side: SelectionSide; label: string; odds: number },
    sideB: { side: SelectionSide; label: string; odds: number }
  ): MarketExposureSummary => {
    const marketPicks = gamePicks.filter((p) => p.market === market);
    const totalEntries = marketPicks.length;
    const totalChips = marketPicks.reduce((sum, p) => sum + p.stake, 0);
    const first = buildSide(market, sideA.side, sideA.label, sideA.odds, totalEntries, totalChips);
    const second = buildSide(market, sideB.side, sideB.label, sideB.odds, totalEntries, totalChips);
    if (totalEntries > 0) {
      second.entryPct = Math.max(0, 100 - first.entryPct);
      second.chipPct = Math.max(0, 100 - first.chipPct);
    }
    return {
      market,
      title,
      totalEntries,
      totalChips,
      sides: [first, second],
    };
  };

  return [
    buildMarket(
      'SPREAD',
      'Spread',
      {
        side: 'AWAY',
        label: `${game.away.name} ${formatSpread(game.odds.spread.awayLine)}`,
        odds: game.odds.spread.awayOdds,
      },
      {
        side: 'HOME',
        label: `${game.home.name} ${formatSpread(game.odds.spread.homeLine)}`,
        odds: game.odds.spread.homeOdds,
      }
    ),
    buildMarket(
      'TOTAL',
      'Total',
      {
        side: 'OVER',
        label: `Over ${game.odds.total.line}`,
        odds: game.odds.total.overOdds,
      },
      {
        side: 'UNDER',
        label: `Under ${game.odds.total.line}`,
        odds: game.odds.total.underOdds,
      }
    ),
    buildMarket(
      'MONEYLINE',
      'Moneyline',
      {
        side: 'AWAY',
        label: `${game.away.name} ML`,
        odds: game.odds.moneyline.awayOdds,
      },
      {
        side: 'HOME',
        label: `${game.home.name} ML`,
        odds: game.odds.moneyline.homeOdds,
      }
    ),
  ];
}
