export type League = 'NBA' | 'NFL' | 'NHL' | 'NCAAB' | 'NCAAF' | 'MLB' | 'UFC';

export type GameStatus = 'UPCOMING' | 'LIVE' | 'FINAL' | 'VOID';

export type MarketType = 'SPREAD' | 'MONEYLINE' | 'TOTAL';

export type SelectionSide = 'AWAY' | 'HOME' | 'OVER' | 'UNDER';

export interface TeamInfo {
  name: string;
  city: string;
  abbr: string;
  record: string;
  fullName: string;
}

export interface GameOdds {
  spread: {
    awayLine: number;
    awayOdds: number;
    awayProb?: number;
    homeLine: number;
    homeOdds: number;
    homeProb?: number;
    available: boolean;
    isStale?: boolean;
  };
  moneyline: {
    awayOdds: number;
    awayProb?: number;
    homeOdds: number;
    homeProb?: number;
    available: boolean;
    isStale?: boolean;
  };
  total: {
    line: number;
    overOdds: number;
    overProb?: number;
    underOdds: number;
    underProb?: number;
    available: boolean;
    isStale?: boolean;
  };
}

export interface GameScore {
  away: number;
  home: number;
}

export interface Game {
  id: string;
  league: League;
  startsAt: string;
  startTimeLabel: string;
  venue: string;
  status: GameStatus;
  rawStatus?: string;
  isLocked: boolean;
  away: TeamInfo;
  home: TeamInfo;
  odds: GameOdds;
  score?: GameScore;
  liveNote?: string;
}

export type PickStatus = 'OPEN' | 'LOCKED' | 'WON' | 'LOST' | 'PUSH' | 'VOID';

export interface BetSlipItem {
  key: string; // `${gameId}_${market}_${side}`
  gameId: string;
  league: League;
  matchupLabel: string;
  awayHomeLabel: string;
  startTimeLabel: string;
  awayTeamName: string;
  awayTeamAbbr: string;
  homeTeamName: string;
  homeTeamAbbr: string;
  market: MarketType;
  side: SelectionSide;
  line?: number;
  odds: number;
  expectedProb?: number;
  expectedLine?: number | null;
  idempotencyKey?: string;
  oddsUpdated?: boolean;
  selectionLabel: string;
  selectionTitle: string;
  stake: number; // chips (1,000 - 3,000 static)
}

export interface PlacedPick {
  id: string;
  playerId: string;
  playerHandle: string;
  gameId: string;
  league: League;
  matchupLabel: string;
  market: MarketType;
  side: SelectionSide;
  line?: number;
  odds: number;
  selectionLabel: string;
  stake: number; // chips
  impliedProb: number;
  toWin: number;
  totalPayout: number; // exact chips / implied_prob
  status: PickStatus;
  netPnL: number;
  placedAt: string; // e.g., "09:42"
  isGameLocked: boolean;
  finalScoreLabel?: string;
}

export interface LiveFeedEntry {
  id: string;
  gameId?: string;
  gameShort: string;
  league: League;
  sideLabel: string;
  market: MarketType;
  odds: number;
  chips: number;
  timestamp: string; // HH:MM:SS
  isUserJustPlaced?: boolean;
}

export interface TournamentPlayer {
  id: string;
  handle: string;
  initials: string;
  accentColor: string;
  isHuman: boolean;
  availableChips: number;
  pendingChips: number;
  burnedChips: number;
  totalWagered: number;
  wins: number;
  losses: number;
  pushes: number;
  voids?: number;
  winPct?: number;
  lastWinningWagerPlacedAt?: string | null;
  hiddenPregameCount: number;
  /** Publicly visible locked or settled picks */
  exposedPicks: PlacedPick[];
}

export type LeaderboardSort = 'RANK' | 'MAX' | 'WAGERED' | 'WIN_PCT';

export interface LeaderboardRow {
  player: TournamentPlayer;
  rank: number;
  rankDelta: number; // positive = moved up, negative = moved down
  totalStack: number;
  maxPotentialStack: number;
  payoutAmount: number;
  inTheMoney: boolean;
  gapToLeader: number;
  gapToBubble: number; // positive = chips behind 5th place
  aliveToWin: boolean;
  sweatCount: number;
  winPercent: number | null;
  clearedMin: boolean;
  shortfall: number;
}

export interface MarketSideExposure {
  side: SelectionSide;
  label: string;
  odds: number;
  entries: number;
  chips: number;
  entryPct: number;
  chipPct: number;
}

export interface MarketExposureSummary {
  market: MarketType;
  title: string;
  totalEntries: number;
  totalChips: number;
  sides: [MarketSideExposure, MarketSideExposure];
}

export interface OpenGameHeatSide {
  label: string;
  chips: number;
  pct: number;
}

export interface OpenGameMarketHeat {
  market: MarketType;
  title: string;
  totalChips: number;
  betsCount: number;
  sides: [OpenGameHeatSide, OpenGameHeatSide];
}

export interface OpenGameHeatSummary {
  gameId: string;
  league: League;
  matchupLabel: string;
  startTimeLabel: string;
  totalChips: number;
  totalBets: number;
  headlineSide: string;
  headlinePct: number;
  spreadSplitPct: number; // away side %
  markets: OpenGameMarketHeat[];
}

export interface PastContestStanding {
  rank: number;
  handle: string;
  initials: string;
  accentColor: string;
  isHuman?: boolean;
  finalStack: number;
  record: string;
  payoutAmount: number;
  burnedChips: number;
}

export interface PastContestResult {
  id: string;
  dateLabel: string;
  title: string;
  totalPlayers: number;
  prizePool: number;
  entryFeeCents: number;
  userRank: number;
  userFinalStack: number;
  userPayout: number;
  userRecord: string;
  userBurnedChips: number;
  userWagered: number;
  topStandings: PastContestStanding[];
}

export type MainTab = 'HUB' | 'BOARD' | 'PICKS' | 'LEADERBOARD';
export type PicksSubTab = 'OPEN' | 'FEED' | 'HISTORY';
export type StandingsSubTab = 'LIVE' | 'PAST';
