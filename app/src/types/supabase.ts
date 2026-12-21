export type DbLeague = 'NBA' | 'NFL' | 'NHL' | 'NCAAB' | 'NCAAF' | 'MLB' | 'UFC';
export type DbMarketType = 'MONEY' | 'SPREAD' | 'TOTAL';
export type DbSide = 'HOME' | 'AWAY' | 'OVER' | 'UNDER';
export type DbContestStatus = 'UPCOMING' | 'OPEN' | 'LOCKED' | 'SETTLED' | 'CANCELLED';
export type DbEntryStatus = 'ACTIVE' | 'SETTLED' | 'DISQUALIFIED';
export type DbWagerStatus = 'OPEN' | 'WON' | 'LOST' | 'PUSH' | 'VOID';

export interface DbProfile {
  id: string;
  username: string;
  created_at: string;
  updated_at: string;
}

export interface DbContest {
  id: string;
  slate_date: string;
  name: string;
  status: DbContestStatus;
  allowed_leagues: string[] | null;
  starting_chips: number;
  min_wager_chips: number;
  max_wager_chips: number;
  min_deployment_chips: number;
  max_entries_per_user: number;
  max_total_entries: number | null;
  entry_fee_cents: number;
  vig_pct: number;
  is_auto_created: boolean;
  deployment_burn_applied_at: string | null;
  settled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbEntry {
  id: string;
  contest_id: string;
  user_id: string;
  entry_number: number;
  status: DbEntryStatus;
  starting_chips: number;
  available_chips: number;
  pending_chips: number;
  wagered_chips: number;
  burned_chips: number;
  won_count: number;
  lost_count: number;
  push_count: number;
  void_count: number;
  last_winning_wager_placed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbEntryMarketLock {
  entry_id: string;
  event_id: string;
  market_type: DbMarketType;
  locked_side: DbSide;
  total_chips: number;
  first_wager_at: string;
  updated_at: string;
}

export interface DbWager {
  id: string;
  contest_id: string;
  entry_id: string;
  event_id: string;
  market_type: DbMarketType;
  side: DbSide;
  market_id: string | null;
  line: number | null;
  implied_prob: number;
  american_odds: number;
  chip_amount: number;
  status: DbWagerStatus;
  payout_chips: number | null;
  idempotency_key: string | null;
  placed_at: string;
  settled_at: string | null;
}

export interface DbBetFeedEvent {
  id: number;
  contest_id: string;
  event_id: string;
  league: string;
  home_team: string;
  away_team: string;
  market_type: DbMarketType;
  side: DbSide;
  line: number | null;
  implied_prob: number;
  american_odds: number;
  chip_amount: number;
  placed_at: string;
}

export interface DbAppGamesBoardRow {
  event_id: string;
  league: string;
  slate_date: string;
  starts_at: string;
  original_starts_at: string | null;
  status: string;
  home_team: string;
  away_team: string;
  went_live_at: string | null;
  final_at: string | null;
  cancelled_at: string | null;
  postponed_at: string | null;
  is_settled: boolean | null;
  is_locked: boolean | null;
  locked_at: string | null;
  ml_home_prob: number | null;
  ml_home_american: number | null;
  ml_away_prob: number | null;
  ml_away_american: number | null;
  ml_confirmed_at: string | null;
  ml_is_stale: boolean | null;
  ml_is_available: boolean | null;
  spread_line: number | null;
  spread_home_prob: number | null;
  spread_home_american: number | null;
  spread_away_prob: number | null;
  spread_away_american: number | null;
  spread_confirmed_at: string | null;
  spread_is_stale: boolean | null;
  spread_is_available: boolean | null;
  total_line: number | null;
  total_over_prob: number | null;
  total_over_american: number | null;
  total_under_prob: number | null;
  total_under_american: number | null;
  total_confirmed_at: string | null;
  total_is_stale: boolean | null;
  total_is_available: boolean | null;
  score_source: string | null;
  score_status: string | null;
  score_detail: string | null;
  score_period: number | null;
  score_clock: string | null;
  home_score: number | null;
  away_score: number | null;
  home_team_abbr: string | null;
  away_team_abbr: string | null;
  score_updated_at: string | null;
  ml_result: string | null;
  ml_settled_at: string | null;
  spread_result: string | null;
  spread_settled_at: string | null;
  total_result: string | null;
  total_settled_at: string | null;
  sr_id: string | null;
  oo_id: string | null;
  espn_event_id: string | null;
}

export interface DbContestLeaderboardRow {
  contest_id: string;
  entry_id: string;
  user_id: string;
  display_name: string;
  entry_number: number;
  status: DbEntryStatus;
  starting_chips: number;
  available_chips: number;
  pending_chips: number;
  total_stack: number;
  wagered_chips: number;
  burned_chips: number;
  deployment_shortfall: number;
  won_count: number;
  lost_count: number;
  push_count: number;
  void_count: number;
  win_pct: number;
  last_winning_wager_placed_at: string | null;
  current_rank: number;
  created_at: string;
  updated_at: string;
}

export interface DbRevealedPickRow {
  wager_id: string;
  contest_id: string;
  entry_id: string;
  user_id: string;
  display_name: string;
  entry_number: number;
  event_id: string;
  league: string;
  home_team: string;
  away_team: string;
  starts_at: string;
  game_status: string;
  market_type: DbMarketType;
  side: DbSide;
  line: number | null;
  implied_prob: number;
  american_odds: number;
  chip_amount: number;
  status: DbWagerStatus;
  payout_chips: number | null;
  placed_at: string;
  settled_at: string | null;
}

export interface DbFieldExposureRow {
  contest_id: string;
  event_id: string;
  league: string;
  home_team: string;
  away_team: string;
  starts_at: string;
  game_status: string;
  market_type: DbMarketType;
  side: DbSide;
  entry_count: number;
  total_chips: number;
  market_entry_count: number;
  market_total_chips: number;
  pct_of_market_entries: number;
  pct_of_market_chips: number;
  total_contest_entries: number;
  pct_of_contest_entries: number;
}
