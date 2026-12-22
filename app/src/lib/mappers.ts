import {
  DbAppGamesBoardRow,
  DbBetFeedEvent,
  DbContest,
  DbContestLeaderboardRow,
  DbFieldExposureRow,
  DbMarketType,
  DbRevealedPickRow,
  DbWager,
} from '../types/supabase';
import {
  Game,
  GameStatus,
  LeaderboardRow,
  League,
  LiveFeedEntry,
  MarketExposureSummary,
  MarketType,
  PlacedPick,
  PickStatus,
  SelectionSide,
  TournamentPlayer,
} from '../types/wager';
import {
  deriveShortTeamName,
  deriveTeamAbbr,
} from '../utils/teamNames';

export { deriveShortTeamName, deriveTeamAbbr };

export const ALL_LEAGUES: League[] = [
  'NBA',
  'NFL',
  'NHL',
  'NCAAB',
  'NCAAF',
  'MLB',
  'UFC',
];

const VOID_STATUSES = new Set(['CANCELED', 'CANCELLED', 'POSTPONED', 'VOID']);
const FINAL_STATUSES = new Set(['FINAL', 'SETTLED']);

const AVATAR_COLORS = [
  '#38BDF8',
  '#22C55E',
  '#A78BFA',
  '#F59E0B',
  '#EC4899',
  '#14B8A6',
  '#FB7185',
  '#60A5FA',
  '#FBBF24',
  '#34D399',
];

export function toDbMarketType(market: MarketType): DbMarketType {
  return market === 'MONEYLINE' ? 'MONEY' : market;
}

export function fromDbMarketType(market: DbMarketType): MarketType {
  return market === 'MONEY' ? 'MONEYLINE' : market;
}

export function normalizeLeague(raw: string): League {
  const upper = raw.toUpperCase();
  if (ALL_LEAGUES.includes(upper as League)) {
    return upper as League;
  }
  return 'NBA';
}

export function formatShortTime(iso: string, includeSeconds = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
    hour12: false,
  });
}

export function formatStartTimeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'TBD';
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function deriveTeamCity(fullName: string): string {
  const trimmed = (fullName || '').trim();
  const parts = trimmed.split(/\s+/);
  return parts.length > 1 ? parts.slice(0, -1).join(' ') : trimmed;
}

export function deriveInitials(name: string): string {
  const cleaned = name.replace(/^@/, '').trim();
  if (!cleaned) return '??';
  const parts = cleaned.split(/[\s_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function colorForId(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function formatSpreadNum(line: number): string {
  if (line === 0) return 'PK';
  return line > 0 ? `+${line}` : `${line}`;
}

export function formatSelectionLabel(
  market: MarketType,
  side: SelectionSide,
  line: number | null | undefined,
  awayName: string,
  homeName: string
): string {
  if (market === 'TOTAL') {
    const dir = side === 'OVER' ? 'Over' : 'Under';
    return line !== null && line !== undefined ? `${dir} ${line}` : dir;
  }
  const team = side === 'AWAY' ? awayName : homeName;
  if (market === 'MONEYLINE') {
    return `${team} ML`;
  }
  if (line === null || line === undefined) {
    return team;
  }
  const sideLine = side === 'AWAY' ? -line : line;
  return `${team} ${formatSpreadNum(sideLine)}`;
}

export function mapAppGameRowToGame(row: DbAppGamesBoardRow): Game {
  const rawStatus = (row.status || '').toUpperCase();
  const startsMs = Date.parse(row.starts_at);
  const startedByClock = !Number.isNaN(startsMs) && startsMs <= Date.now();
  const isLocked = Boolean(row.is_locked) || rawStatus !== 'OPEN_PREGAME' || startedByClock;

  let status: GameStatus = 'UPCOMING';
  if (VOID_STATUSES.has(rawStatus)) {
    status = 'VOID';
  } else if (FINAL_STATUSES.has(rawStatus) || row.score_status === 'POST') {
    status = 'FINAL';
  } else if (isLocked) {
    status = 'LIVE';
  }

  const league = normalizeLeague(row.league);
  const awayAbbr = deriveTeamAbbr(row.away_team, row.away_team_abbr, league);
  const homeAbbr = deriveTeamAbbr(row.home_team, row.home_team_abbr, league);

  const hasScore =
    row.away_score !== null &&
    row.away_score !== undefined &&
    row.home_score !== null &&
    row.home_score !== undefined;

  const homeSpread = row.spread_line ?? 0;
  const awaySpread = homeSpread === 0 ? 0 : Number((-homeSpread).toFixed(2));

  let liveNote: string | undefined;
  if (status === 'LIVE') {
    liveNote =
      row.score_detail ||
      (row.score_period && row.score_clock
        ? `P${row.score_period} ${row.score_clock}`
        : 'LIVE');
  } else if (status === 'FINAL') {
    liveNote = row.score_detail || 'FINAL';
  } else if (status === 'VOID') {
    liveNote = rawStatus === 'POSTPONED' ? 'POSTPONED' : 'VOIDED';
  }

  return {
    id: row.event_id,
    league,
    startsAt: row.starts_at,
    startTimeLabel:
      status === 'LIVE'
        ? liveNote || 'LIVE'
        : status === 'FINAL'
        ? 'FINAL'
        : status === 'VOID'
        ? liveNote || 'VOID'
        : formatStartTimeLabel(row.starts_at),
    venue: row.league,
    status,
    rawStatus,
    isLocked,
    away: {
      name: deriveShortTeamName(row.away_team, league),
      city: deriveTeamCity(row.away_team),
      abbr: awayAbbr,
      record: '',
      fullName: row.away_team,
    },
    home: {
      name: deriveShortTeamName(row.home_team, league),
      city: deriveTeamCity(row.home_team),
      abbr: homeAbbr,
      record: '',
      fullName: row.home_team,
    },
    odds: {
      spread: {
        awayLine: awaySpread,
        awayOdds: row.spread_away_american ?? 0,
        awayProb: row.spread_away_prob ?? undefined,
        homeLine: homeSpread,
        homeOdds: row.spread_home_american ?? 0,
        homeProb: row.spread_home_prob ?? undefined,
        available: Boolean(row.spread_is_available) && row.spread_home_american !== null && row.spread_away_american !== null,
        isStale: Boolean(row.spread_is_stale),
      },
      moneyline: {
        awayOdds: row.ml_away_american ?? 0,
        awayProb: row.ml_away_prob ?? undefined,
        homeOdds: row.ml_home_american ?? 0,
        homeProb: row.ml_home_prob ?? undefined,
        available: Boolean(row.ml_is_available) && row.ml_home_american !== null && row.ml_away_american !== null,
        isStale: Boolean(row.ml_is_stale),
      },
      total: {
        line: row.total_line ?? 0,
        overOdds: row.total_over_american ?? 0,
        overProb: row.total_over_prob ?? undefined,
        underOdds: row.total_under_american ?? 0,
        underProb: row.total_under_prob ?? undefined,
        available: Boolean(row.total_is_available) && row.total_over_american !== null && row.total_under_american !== null,
        isStale: Boolean(row.total_is_stale),
      },
    },
    score: hasScore
      ? {
          away: Number(row.away_score),
          home: Number(row.home_score),
        }
      : undefined,
    liveNote,
  };
}

export function mapDbWagerToPlacedPick(
  wager: DbWager,
  gameById: Map<string, Game>,
  playerHandle: string,
  playerId: string
): PlacedPick {
  const game = gameById.get(wager.event_id);
  const market = fromDbMarketType(wager.market_type);
  const isLocked = Boolean(game?.isLocked) || wager.status !== 'OPEN';
  const status: PickStatus =
    wager.status === 'OPEN' && isLocked ? 'LOCKED' : wager.status;

  const awayName = game?.away.name ?? 'Away';
  const homeName = game?.home.name ?? 'Home';
  const matchupLabel = game ? `${game.away.abbr} @ ${game.home.abbr}` : wager.event_id;
  const totalPayout =
    wager.payout_chips !== null && wager.payout_chips !== undefined
      ? Number(wager.payout_chips)
      : Math.round(wager.chip_amount / Number(wager.implied_prob));
  const toWin = Math.max(0, Math.round(wager.chip_amount / Number(wager.implied_prob) - wager.chip_amount));

  let netPnL = 0;
  if (wager.status === 'WON') netPnL = Math.round(totalPayout - wager.chip_amount);
  else if (wager.status === 'LOST') netPnL = -wager.chip_amount;

  const finalScoreLabel =
    game?.status === 'FINAL' && game.score
      ? `${game.away.abbr} ${game.score.away} - ${game.home.abbr} ${game.score.home}`
      : undefined;

  return {
    id: wager.id,
    playerId,
    playerHandle,
    gameId: wager.event_id,
    league: game?.league ?? 'NBA',
    matchupLabel,
    market,
    side: wager.side,
    line:
      wager.line === null || wager.line === undefined
        ? undefined
        : market === 'SPREAD' && wager.side === 'AWAY'
        ? Number((-Number(wager.line)).toFixed(2))
        : Number(wager.line),
    odds: wager.american_odds,
    selectionLabel: formatSelectionLabel(market, wager.side, wager.line, awayName, homeName),
    stake: wager.chip_amount,
    impliedProb: Number(wager.implied_prob),
    toWin,
    totalPayout,
    status,
    netPnL,
    placedAt: formatShortTime(wager.placed_at, false),
    isGameLocked: isLocked,
    finalScoreLabel,
  };
}

export function mapFeedEventToLiveFeedEntry(
  row: DbBetFeedEvent,
  isUserJustPlaced = false
): LiveFeedEntry {
  const market = fromDbMarketType(row.market_type);
  const league = normalizeLeague(row.league);
  const awayShort = deriveShortTeamName(row.away_team, league);
  const homeShort = deriveShortTeamName(row.home_team, league);
  const awayAbbr = deriveTeamAbbr(row.away_team, null, league);
  const homeAbbr = deriveTeamAbbr(row.home_team, null, league);

  return {
    id: String(row.id),
    gameId: row.event_id,
    gameShort: `${awayAbbr} @ ${homeAbbr}`,
    league,
    sideLabel: formatSelectionLabel(market, row.side, row.line, awayShort, homeShort),
    market,
    odds: row.american_odds,
    chips: row.chip_amount,
    timestamp: formatShortTime(row.placed_at, true),
    isUserJustPlaced,
  };
}

export function mapLeaderboardRows(
  rows: DbContestLeaderboardRow[],
  contest: DbContest | null,
  currentUserId: string | null,
  userExposedPicks: PlacedPick[] = []
): LeaderboardRow[] {
  const minDeployment = contest?.min_deployment_chips ?? 12000;
  const leaderStack = rows.length > 0 ? Number(rows[0].total_stack) : 0;

  return rows.map((row) => {
    const isHuman = Boolean(currentUserId && row.user_id === currentUserId);
    const totalStack = Number(row.total_stack);
    const availableChips = Number(row.available_chips);
    const pendingChips = Number(row.pending_chips);
    const wageredChips = Number(row.wagered_chips);
    const burnedChips = Number(row.burned_chips);
    const shortfall = Number(row.deployment_shortfall);
    const decided = row.won_count + row.lost_count;
    const winPercent = decided > 0 ? Math.round(Number(row.win_pct) * 100) : null;

    const player: TournamentPlayer = {
      id: row.entry_id,
      handle: row.display_name,
      initials: deriveInitials(row.display_name),
      accentColor: isHuman ? '#D4AF37' : colorForId(row.entry_id),
      isHuman,
      availableChips,
      pendingChips,
      burnedChips,
      totalWagered: wageredChips,
      wins: row.won_count,
      losses: row.lost_count,
      pushes: row.push_count,
      voids: row.void_count,
      winPct: Number(row.win_pct),
      lastWinningWagerPlacedAt: row.last_winning_wager_placed_at,
      hiddenPregameCount: 0,
      exposedPicks: isHuman ? userExposedPicks : [],
    };

    const estMax = Math.round(availableChips + pendingChips * 1.95);

    return {
      player,
      rank: row.current_rank,
      rankDelta: 0,
      totalStack,
      maxPotentialStack: pendingChips > 0 ? estMax : Math.round(availableChips),
      payoutAmount: 0, // Strictly chips-only when entry_fee_cents === 0
      inTheMoney: false,
      gapToLeader: Math.max(0, leaderStack - totalStack),
      gapToBubble: 0,
      aliveToWin: true,
      sweatCount: pendingChips > 0 ? 1 : 0,
      winPercent,
      clearedMin: wageredChips >= minDeployment,
      shortfall,
    };
  });
}

export function mapRevealedPickToPlacedPick(row: DbRevealedPickRow): PlacedPick {
  const market = fromDbMarketType(row.market_type);
  const league = normalizeLeague(row.league);
  const awayShort = deriveShortTeamName(row.away_team, league);
  const homeShort = deriveShortTeamName(row.home_team, league);
  const awayAbbr = deriveTeamAbbr(row.away_team, null, league);
  const homeAbbr = deriveTeamAbbr(row.home_team, null, league);

  const totalPayout =
    row.payout_chips !== null && row.payout_chips !== undefined
      ? Number(row.payout_chips)
      : Math.round(row.chip_amount / Number(row.implied_prob));
  const toWin = Math.max(0, Math.round(row.chip_amount / Number(row.implied_prob) - row.chip_amount));

  let netPnL = 0;
  if (row.status === 'WON') netPnL = Math.round(totalPayout - row.chip_amount);
  else if (row.status === 'LOST') netPnL = -row.chip_amount;

  return {
    id: row.wager_id,
    playerId: row.entry_id,
    playerHandle: row.display_name,
    gameId: row.event_id,
    league,
    matchupLabel: `${awayAbbr} @ ${homeAbbr}`,
    market,
    side: row.side,
    line:
      row.line === null || row.line === undefined
        ? undefined
        : market === 'SPREAD' && row.side === 'AWAY'
        ? Number((-Number(row.line)).toFixed(2))
        : Number(row.line),
    odds: row.american_odds,
    selectionLabel: formatSelectionLabel(market, row.side, row.line, awayShort, homeShort),
    stake: row.chip_amount,
    impliedProb: Number(row.implied_prob),
    toWin,
    totalPayout,
    status: row.status === 'OPEN' ? 'LOCKED' : row.status,
    netPnL,
    placedAt: formatShortTime(row.placed_at, false),
    isGameLocked: true,
  };
}

export function mapFieldExposureRows(
  rows: DbFieldExposureRow[],
  game: Game
): MarketExposureSummary[] {
  const byMarket = new Map<DbMarketType, DbFieldExposureRow[]>();
  rows.forEach((row) => {
    const list = byMarket.get(row.market_type) ?? [];
    list.push(row);
    byMarket.set(row.market_type, list);
  });

  const marketOrder: DbMarketType[] = ['SPREAD', 'MONEY', 'TOTAL'];
  const summaries: MarketExposureSummary[] = [];

  marketOrder.forEach((dbMarket) => {
    const group = byMarket.get(dbMarket);
    if (!group || group.length === 0) return;

    const market = fromDbMarketType(dbMarket);
    const title = market === 'SPREAD' ? 'Spread' : market === 'MONEYLINE' ? 'Moneyline' : 'Total';
    const sidesSpec: Array<[SelectionSide, SelectionSide]> =
      dbMarket === 'TOTAL' ? [['OVER', 'UNDER']] : [['AWAY', 'HOME']];
    const [sideA, sideB] = sidesSpec[0];

    const rowA = group.find((r) => r.side === sideA);
    const rowB = group.find((r) => r.side === sideB);

    const makeSide = (side: SelectionSide, r?: DbFieldExposureRow) => {
      const label =
        dbMarket === 'TOTAL'
          ? side === 'OVER'
            ? `Over ${game.odds.total.line || ''}`.trim()
            : `Under ${game.odds.total.line || ''}`.trim()
          : side === 'AWAY'
          ? game.away.name
          : game.home.name;
      const odds =
        dbMarket === 'TOTAL'
          ? side === 'OVER'
            ? game.odds.total.overOdds
            : game.odds.total.underOdds
          : dbMarket === 'SPREAD'
          ? side === 'AWAY'
            ? game.odds.spread.awayOdds
            : game.odds.spread.homeOdds
          : side === 'AWAY'
          ? game.odds.moneyline.awayOdds
          : game.odds.moneyline.homeOdds;

      return {
        side,
        label,
        odds,
        entries: r?.entry_count ?? 0,
        chips: r?.total_chips ?? 0,
        entryPct: Math.round(Number(r?.pct_of_market_entries ?? 0)),
        chipPct: Math.round(Number(r?.pct_of_market_chips ?? 0)),
      };
    };

    const totalEntries = Math.max(rowA?.market_entry_count ?? 0, rowB?.market_entry_count ?? 0);
    const totalChips = Math.max(rowA?.market_total_chips ?? 0, rowB?.market_total_chips ?? 0);

    summaries.push({
      market,
      title,
      totalEntries,
      totalChips,
      sides: [makeSide(sideA, rowA), makeSide(sideB, rowB)],
    });
  });

  return summaries;
}

export function extractRpcErrorCode(message: string): string {
  const match = message.match(/^([A-Z0-9_]+):/);
  return match ? match[1] : 'UNKNOWN_ERROR';
}

export function applyVigProb(
  fairProb: number | null | undefined,
  vigPct = 0.024
): number | null {
  if (fairProb === null || fairProb === undefined) return null;
  const p = Number(fairProb);
  if (!Number.isFinite(p) || p <= 0 || p >= 1) return null;
  return Number(Math.min(p * (1 + vigPct), 0.995).toFixed(4));
}

export function probToAmerican(prob: number | null | undefined): number | null {
  if (prob === null || prob === undefined) return null;
  const p = Number(prob);
  if (!Number.isFinite(p) || p <= 0 || p >= 1) return null;
  return p >= 0.5
    ? -Math.round((100 * p) / (1 - p))
    : Math.round((100 * (1 - p)) / p);
}

function toFiniteNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * Patches a single Game directly from a Supabase Realtime `odds_current_games`
 * payload without triggering any additional REST queries.
 */
export function patchGameWithOddsRow(
  game: Game,
  row: Record<string, unknown>,
  vigPct = 0.024
): Game {
  const rawStatus =
    typeof row.status === 'string' && row.status.trim().length > 0
      ? row.status.toUpperCase()
      : game.rawStatus;
  const isVoided = VOID_STATUSES.has(rawStatus);
  const isLocked =
    Boolean(row.is_locked ?? game.isLocked) ||
    rawStatus !== 'OPEN_PREGAME' ||
    game.status === 'LIVE' ||
    game.status === 'FINAL' ||
    isVoided;

  let status: GameStatus = game.status;
  if (isVoided) {
    status = 'VOID';
  } else if (FINAL_STATUSES.has(rawStatus)) {
    status = 'FINAL';
  } else if (isLocked && status === 'UPCOMING') {
    status = 'LIVE';
  }

  const mlHomeFair = toFiniteNumberOrNull(row.ml_home_prob);
  const mlAwayFair = toFiniteNumberOrNull(row.ml_away_prob);
  const spreadLineRaw = toFiniteNumberOrNull(row.spread_line);
  const spreadHomeFair = toFiniteNumberOrNull(row.spread_home_prob);
  const spreadAwayFair = toFiniteNumberOrNull(row.spread_away_prob);
  const totalLineRaw = toFiniteNumberOrNull(row.total_line);
  const totalOverFair = toFiniteNumberOrNull(row.total_over_prob);
  const totalUnderFair = toFiniteNumberOrNull(row.total_under_prob);

  const mlHomeProb = applyVigProb(mlHomeFair, vigPct);
  const mlAwayProb = applyVigProb(mlAwayFair, vigPct);
  const spreadHomeProb = applyVigProb(spreadHomeFair, vigPct);
  const spreadAwayProb = applyVigProb(spreadAwayFair, vigPct);
  const totalOverProb = applyVigProb(totalOverFair, vigPct);
  const totalUnderProb = applyVigProb(totalUnderFair, vigPct);

  const mlHomeAmerican = isVoided ? null : probToAmerican(mlHomeProb);
  const mlAwayAmerican = isVoided ? null : probToAmerican(mlAwayProb);
  const spreadHomeAmerican = isVoided ? null : probToAmerican(spreadHomeProb);
  const spreadAwayAmerican = isVoided ? null : probToAmerican(spreadAwayProb);
  const totalOverAmerican = isVoided ? null : probToAmerican(totalOverProb);
  const totalUnderAmerican = isVoided ? null : probToAmerican(totalUnderProb);

  const homeSpread = spreadLineRaw ?? game.odds.spread.homeLine;
  const awaySpread = homeSpread === 0 ? 0 : Number((-homeSpread).toFixed(2));
  const totalLine = totalLineRaw ?? game.odds.total.line;

  return {
    ...game,
    status,
    rawStatus,
    isLocked,
    startTimeLabel:
      status === 'LIVE'
        ? game.liveNote || 'LIVE'
        : status === 'FINAL'
        ? 'FINAL'
        : status === 'VOID'
        ? rawStatus === 'POSTPONED'
          ? 'POSTPONED'
          : 'VOIDED'
        : game.startTimeLabel,
    odds: {
      spread: {
        ...game.odds.spread,
        awayLine: awaySpread,
        awayOdds: spreadAwayAmerican ?? 0,
        awayProb: spreadAwayProb ?? undefined,
        homeLine: homeSpread,
        homeOdds: spreadHomeAmerican ?? 0,
        homeProb: spreadHomeProb ?? undefined,
        available:
          !isVoided &&
          !isLocked &&
          spreadLineRaw !== null &&
          spreadHomeAmerican !== null &&
          spreadAwayAmerican !== null,
      },
      moneyline: {
        ...game.odds.moneyline,
        awayOdds: mlAwayAmerican ?? 0,
        awayProb: mlAwayProb ?? undefined,
        homeOdds: mlHomeAmerican ?? 0,
        homeProb: mlHomeProb ?? undefined,
        available:
          !isVoided &&
          !isLocked &&
          mlHomeAmerican !== null &&
          mlAwayAmerican !== null,
      },
      total: {
        ...game.odds.total,
        line: totalLine,
        overOdds: totalOverAmerican ?? 0,
        overProb: totalOverProb ?? undefined,
        underOdds: totalUnderAmerican ?? 0,
        underProb: totalUnderProb ?? undefined,
        available:
          !isVoided &&
          !isLocked &&
          totalLineRaw !== null &&
          totalOverAmerican !== null &&
          totalUnderAmerican !== null,
      },
    },
  };
}

/**
 * Patches a single Game directly from a Supabase Realtime `game_scores`
 * payload without triggering any additional REST queries.
 */
export function patchGameWithScoreRow(
  game: Game,
  row: Record<string, unknown>
): Game {
  const scoreStatus =
    typeof row.score_status === 'string' ? row.score_status.toUpperCase() : null;
  const statusDetail =
    typeof row.status_detail === 'string' ? row.status_detail : null;
  const period = toFiniteNumberOrNull(row.period);
  const clock = typeof row.clock === 'string' ? row.clock : null;
  const awayScore = toFiniteNumberOrNull(row.away_score);
  const homeScore = toFiniteNumberOrNull(row.home_score);
  const awayAbbrRaw =
    typeof row.away_team_abbr === 'string' ? row.away_team_abbr : null;
  const homeAbbrRaw =
    typeof row.home_team_abbr === 'string' ? row.home_team_abbr : null;

  let status: GameStatus = game.status;
  if (scoreStatus === 'POST') {
    status = 'FINAL';
  } else if (scoreStatus === 'IN' && status !== 'VOID' && status !== 'FINAL') {
    status = 'LIVE';
  }

  let liveNote = game.liveNote;
  if (status === 'LIVE') {
    liveNote =
      statusDetail ||
      (period && clock ? `P${period} ${clock}` : game.liveNote || 'LIVE');
  } else if (status === 'FINAL') {
    liveNote = statusDetail || 'FINAL';
  }

  const hasScore = awayScore !== null && homeScore !== null;

  return {
    ...game,
    status,
    isLocked: status === 'FINAL' || status === 'LIVE' ? true : game.isLocked,
    liveNote,
    startTimeLabel:
      status === 'LIVE'
        ? liveNote || 'LIVE'
        : status === 'FINAL'
        ? 'FINAL'
        : game.startTimeLabel,
    away: awayAbbrRaw
      ? { ...game.away, abbr: deriveTeamAbbr(game.away.fullName, awayAbbrRaw, game.league) }
      : game.away,
    home: homeAbbrRaw
      ? { ...game.home, abbr: deriveTeamAbbr(game.home.fullName, homeAbbrRaw, game.league) }
      : game.home,
    score: hasScore
      ? { away: awayScore, home: homeScore }
      : game.score,
  };
}
