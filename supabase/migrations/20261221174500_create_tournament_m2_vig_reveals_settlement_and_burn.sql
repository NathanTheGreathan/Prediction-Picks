-- ============================================================================
-- Milestone 2: 2.4% Pinnacle-Style Vig, Tip-Off Reveal & Field Exposure RPCs,
--              Auto-Settlement, 12k Minimum-Deployment Burn, Tie-Breakers,
--              and 1-Minute Settlement Cron
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) Helper: proportional vig application (raw NoVig fair probs stay untouched)
-- ----------------------------------------------------------------------------
create or replace function public.apply_vig_prob(
  p_fair_prob numeric,
  p_vig_pct numeric default 0.024
)
returns numeric(6,4)
language sql
immutable
security invoker
set search_path = ''
as $$
  select case
    when p_fair_prob is null or p_fair_prob <= 0 or p_fair_prob >= 1 then null
    else round(least(p_fair_prob * (1.0 + coalesce(p_vig_pct, 0.024)), 0.995), 4)::numeric(6,4)
  end;
$$;

-- ----------------------------------------------------------------------------
-- 2) Schema updates: contests (vig_pct, burn/settle timestamps) & entries stats
-- ----------------------------------------------------------------------------
alter table public.contests
  add column if not exists vig_pct numeric(5,4) not null default 0.024
    check (vig_pct >= 0 and vig_pct <= 0.25),
  add column if not exists deployment_burn_applied_at timestamptz,
  add column if not exists settled_at timestamptz;

alter table public.entries
  add column if not exists pending_chips integer not null default 0 check (pending_chips >= 0),
  add column if not exists won_count integer not null default 0 check (won_count >= 0),
  add column if not exists lost_count integer not null default 0 check (lost_count >= 0),
  add column if not exists push_count integer not null default 0 check (push_count >= 0),
  add column if not exists void_count integer not null default 0 check (void_count >= 0),
  add column if not exists last_winning_wager_placed_at timestamptz;

-- Backfill denormalized entry stats from any existing wagers (idempotent)
with agg as (
  select
    entry_id,
    coalesce(sum(chip_amount) filter (where status = 'OPEN'), 0)::integer as pending_chips,
    count(*) filter (where status = 'WON')::integer as won_count,
    count(*) filter (where status = 'LOST')::integer as lost_count,
    count(*) filter (where status = 'PUSH')::integer as push_count,
    count(*) filter (where status = 'VOID')::integer as void_count,
    max(placed_at) filter (where status = 'WON') as last_winning_wager_placed_at
  from public.wagers
  group by entry_id
)
update public.entries e
set
  pending_chips = agg.pending_chips,
  won_count = agg.won_count,
  lost_count = agg.lost_count,
  push_count = agg.push_count,
  void_count = agg.void_count,
  last_winning_wager_placed_at = agg.last_winning_wager_placed_at
from agg
where e.id = agg.entry_id;

create index if not exists idx_entries_contest_leaderboard
  on public.entries (
    contest_id,
    (available_chips + pending_chips) desc,
    wagered_chips desc,
    last_winning_wager_placed_at asc nulls last
  );

-- ----------------------------------------------------------------------------
-- 3) Update odds_current_games_american view to apply default 2.4% vig
--    (keeps exact column order/types for app_games_board compatibility;
--     raw NoVig fair probs in public.odds_current_games remain untouched)
-- ----------------------------------------------------------------------------
create or replace view public.odds_current_games_american
with (security_invoker = true) as
with base as (
  select
    o.*,
    coalesce(g.status, o.status) as live_status,
    coalesce(o.slate_date, g.slate_date, public.compute_slate_date(o.starts_at)) as eff_slate_date,
    coalesce(g.status, o.status) in ('CANCELED', 'CANCELLED', 'POSTPONED', 'VOID') as is_voided_game,
    (not o.is_locked) and (o.ml_home_prob is not null) and (o.ml_confirmed_at is null or now() - o.ml_confirmed_at > interval '5 minutes') as ml_is_stale,
    (not o.is_locked) and (o.spread_line is not null) and (o.spread_confirmed_at is null or now() - o.spread_confirmed_at > interval '5 minutes') as spread_is_stale,
    (not o.is_locked) and (o.total_line is not null) and (o.total_confirmed_at is null or now() - o.total_confirmed_at > interval '5 minutes') as total_is_stale,
    public.apply_vig_prob(o.ml_home_prob, 0.024) as v_ml_home_prob,
    public.apply_vig_prob(o.ml_away_prob, 0.024) as v_ml_away_prob,
    public.apply_vig_prob(o.spread_home_prob, 0.024) as v_spread_home_prob,
    public.apply_vig_prob(o.spread_away_prob, 0.024) as v_spread_away_prob,
    public.apply_vig_prob(o.total_over_prob, 0.024) as v_total_over_prob,
    public.apply_vig_prob(o.total_under_prob, 0.024) as v_total_under_prob
  from public.odds_current_games o
  left join public.games g on g.event_id = o.event_id
)
select
  event_id,
  league,
  eff_slate_date as slate_date,
  starts_at,
  live_status as status,
  home_team,
  away_team,

  case when is_voided_game or (not is_locked and ml_is_stale) then null else v_ml_home_prob end as ml_home_prob,
  case when is_voided_game or (not is_locked and ml_is_stale) then null else public.prob_to_american(v_ml_home_prob) end as ml_home_american,
  case when is_voided_game or (not is_locked and ml_is_stale) then null else v_ml_away_prob end as ml_away_prob,
  case when is_voided_game or (not is_locked and ml_is_stale) then null else public.prob_to_american(v_ml_away_prob) end as ml_away_american,
  ml_market_id,
  ml_confirmed_at,
  ml_is_stale,
  (not is_locked and not is_voided_game and live_status = 'OPEN_PREGAME' and starts_at > now() and ml_home_prob is not null and not ml_is_stale) as ml_is_available,

  case when is_voided_game or (not is_locked and spread_is_stale) then null else spread_line end as spread_line,
  case when is_voided_game or (not is_locked and spread_is_stale) then null else v_spread_home_prob end as spread_home_prob,
  case when is_voided_game or (not is_locked and spread_is_stale) then null else public.prob_to_american(v_spread_home_prob) end as spread_home_american,
  case when is_voided_game or (not is_locked and spread_is_stale) then null else v_spread_away_prob end as spread_away_prob,
  case when is_voided_game or (not is_locked and spread_is_stale) then null else public.prob_to_american(v_spread_away_prob) end as spread_away_american,
  spread_market_id,
  spread_confirmed_at,
  spread_is_stale,
  (not is_locked and not is_voided_game and live_status = 'OPEN_PREGAME' and starts_at > now() and spread_line is not null and not spread_is_stale) as spread_is_available,

  case when is_voided_game or (not is_locked and total_is_stale) then null else total_line end as total_line,
  case when is_voided_game or (not is_locked and total_is_stale) then null else v_total_over_prob end as total_over_prob,
  case when is_voided_game or (not is_locked and total_is_stale) then null else public.prob_to_american(v_total_over_prob) end as total_over_american,
  case when is_voided_game or (not is_locked and total_is_stale) then null else v_total_under_prob end as total_under_prob,
  case when is_voided_game or (not is_locked and total_is_stale) then null else public.prob_to_american(v_total_under_prob) end as total_under_american,
  total_market_id,
  total_confirmed_at,
  total_is_stale,
  (not is_locked and not is_voided_game and live_status = 'OPEN_PREGAME' and starts_at > now() and total_line is not null and not total_is_stale) as total_is_available,

  is_locked,
  locked_at,
  source_updated_at,
  updated_at
from base;

grant select on public.odds_current_games_american to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 4) Update place_wager: apply contest.vig_pct to raw fair prob (no double-vig)
--    and maintain entries.pending_chips
-- ----------------------------------------------------------------------------
create or replace function public.place_wager(
  p_entry_id uuid,
  p_event_id text,
  p_market_type text,
  p_side text,
  p_chip_amount integer,
  p_expected_line numeric default null,
  p_expected_prob numeric default null,
  p_idempotency_key uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_market_type text := upper(trim(coalesce(p_market_type, '')));
  v_side text := upper(trim(coalesce(p_side, '')));
  v_entry public.entries%rowtype;
  v_contest public.contests%rowtype;
  v_odds_view public.odds_current_games_american%rowtype;
  v_odds_raw public.odds_current_games%rowtype;
  v_existing_wager public.wagers%rowtype;
  v_lock public.entry_market_locks%rowtype;
  v_market_is_available boolean;
  v_market_id text;
  v_line numeric(6,2);
  v_fair_prob numeric(6,4);
  v_prob numeric(6,4);
  v_american integer;
  v_new_total_chips integer;
  v_wager public.wagers%rowtype;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED: You must be signed in to place a wager.'
      using errcode = '42501';
  end if;

  if v_market_type not in ('MONEY', 'SPREAD', 'TOTAL') then
    raise exception 'INVALID_MARKET_TYPE: Must be MONEY, SPREAD, or TOTAL.'
      using errcode = '22023';
  end if;

  if (v_market_type in ('MONEY', 'SPREAD') and v_side not in ('HOME', 'AWAY'))
     or (v_market_type = 'TOTAL' and v_side not in ('OVER', 'UNDER')) then
    raise exception 'INVALID_SIDE: Side % is invalid for market type %.', v_side, v_market_type
      using errcode = '22023';
  end if;

  if p_chip_amount is null or p_chip_amount <= 0 then
    raise exception 'INVALID_AMOUNT: Chip amount must be a positive integer.'
      using errcode = '22023';
  end if;

  -- Lock the entry row to serialize concurrent wagers and prevent race-condition hedges / double-spends
  select *
  into v_entry
  from public.entries
  where id = p_entry_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'ENTRY_NOT_FOUND: Entry does not exist or does not belong to you.'
      using errcode = '42501';
  end if;

  -- Idempotent replay check
  if p_idempotency_key is not null then
    select *
    into v_existing_wager
    from public.wagers
    where entry_id = v_entry.id
      and idempotency_key = p_idempotency_key;

    if found then
      return jsonb_build_object(
        'idempotent_replay', true,
        'wager', to_jsonb(v_existing_wager),
        'available_chips', v_entry.available_chips,
        'pending_chips', v_entry.pending_chips,
        'wagered_chips', v_entry.wagered_chips,
        'burned_chips', v_entry.burned_chips
      );
    end if;
  end if;

  if v_entry.status <> 'ACTIVE' then
    raise exception 'ENTRY_NOT_ACTIVE: Entry is not active (status: %).', v_entry.status
      using errcode = '22023';
  end if;

  select *
  into v_contest
  from public.contests
  where id = v_entry.contest_id;

  if v_contest.status <> 'OPEN' then
    raise exception 'CONTEST_NOT_OPEN: Contest is not open for wagering (status: %).', v_contest.status
      using errcode = '22023';
  end if;

  if p_chip_amount < v_contest.min_wager_chips or p_chip_amount > v_contest.max_wager_chips then
    raise exception 'WAGER_LIMIT_VIOLATION: Wager must be between % and % chips.',
      v_contest.min_wager_chips, v_contest.max_wager_chips
      using errcode = '22023';
  end if;

  if p_chip_amount::numeric(14,2) > v_entry.available_chips then
    raise exception 'INSUFFICIENT_CHIPS: Available stack (%) is less than wager amount (%).',
      v_entry.available_chips, p_chip_amount
      using errcode = '22023';
  end if;

  -- Fetch availability flags from the view and raw NoVig fair probabilities from the base table
  select *
  into v_odds_view
  from public.odds_current_games_american
  where event_id = p_event_id;

  if not found then
    raise exception 'EVENT_NOT_FOUND: Event % was not found on the live odds board.', p_event_id
      using errcode = 'P0002';
  end if;

  select *
  into v_odds_raw
  from public.odds_current_games
  where event_id = p_event_id;

  if v_odds_view.slate_date <> v_contest.slate_date then
    raise exception 'EVENT_NOT_IN_SLATE: Event slate date (%) does not match contest slate date (%).',
      v_odds_view.slate_date, v_contest.slate_date
      using errcode = '22023';
  end if;

  if v_contest.allowed_leagues is not null and not (v_odds_view.league = any(v_contest.allowed_leagues)) then
    raise exception 'LEAGUE_NOT_ALLOWED: League % is not eligible for this contest.', v_odds_view.league
      using errcode = '22023';
  end if;

  if v_market_type = 'MONEY' then
    v_market_is_available := coalesce(v_odds_view.ml_is_available, false);
    v_market_id := v_odds_raw.ml_market_id;
    v_line := null;
    if v_side = 'HOME' then
      v_fair_prob := v_odds_raw.ml_home_prob;
    else
      v_fair_prob := v_odds_raw.ml_away_prob;
    end if;
  elsif v_market_type = 'SPREAD' then
    v_market_is_available := coalesce(v_odds_view.spread_is_available, false);
    v_market_id := v_odds_raw.spread_market_id;
    v_line := v_odds_raw.spread_line;
    if v_side = 'HOME' then
      v_fair_prob := v_odds_raw.spread_home_prob;
    else
      v_fair_prob := v_odds_raw.spread_away_prob;
    end if;
  else
    v_market_is_available := coalesce(v_odds_view.total_is_available, false);
    v_market_id := v_odds_raw.total_market_id;
    v_line := v_odds_raw.total_line;
    if v_side = 'OVER' then
      v_fair_prob := v_odds_raw.total_over_prob;
    else
      v_fair_prob := v_odds_raw.total_under_prob;
    end if;
  end if;

  -- Apply contest-specific Pinnacle-style proportional vig to raw NoVig fair probability
  v_prob := public.apply_vig_prob(v_fair_prob, v_contest.vig_pct);
  v_american := public.prob_to_american(v_prob);

  if not v_market_is_available or v_prob is null or v_prob <= 0 or v_prob >= 1 or v_american is null then
    raise exception 'MARKET_UNAVAILABLE: Market % on % is locked, started, voided, or stale.', v_market_type, p_event_id
      using errcode = '22023';
  end if;

  -- Optional slippage guard against live line/odds movement
  if p_expected_line is not null and v_line is distinct from p_expected_line then
    raise exception 'LINE_CHANGED: Line moved from % to %.', p_expected_line, v_line
      using errcode = '40001';
  end if;

  if p_expected_prob is not null and abs(v_prob - p_expected_prob) > 0.0001 then
    raise exception 'ODDS_CHANGED: Implied probability moved from % to %.', p_expected_prob, v_prob
      using errcode = '40001';
  end if;

  -- Anti-hedging + single wager per event/market + cumulative max check
  select *
  into v_lock
  from public.entry_market_locks
  where entry_id = v_entry.id
    and event_id = p_event_id
    and market_type = v_market_type
  for update;

  if found then
    if v_lock.locked_side <> v_side then
      raise exception 'ANTI_HEDGE_LOCKED: This entry is already locked on % for % (%).',
        v_lock.locked_side, v_market_type, p_event_id
        using errcode = '22023';
    end if;

    raise exception 'MARKET_ALREADY_WAGERED: Only one wager is permitted per event and market type (% on %).',
      v_market_type, p_event_id
      using errcode = '22023';
  end if;

  v_new_total_chips := coalesce(v_lock.total_chips, 0) + p_chip_amount;
  if v_new_total_chips > v_contest.max_wager_chips then
    raise exception 'MARKET_LIMIT_EXCEEDED: Cumulative wager (% chips) exceeds max (% chips) for % (%).',
      v_new_total_chips, v_contest.max_wager_chips, v_market_type, p_event_id
      using errcode = '22023';
  end if;

  insert into public.entry_market_locks (
    entry_id,
    event_id,
    market_type,
    locked_side,
    total_chips
  )
  values (
    v_entry.id,
    p_event_id,
    v_market_type,
    v_side,
    v_new_total_chips
  );

  -- Atomic bankroll debit + pending_chips tracking
  update public.entries
  set
    available_chips = round(available_chips - p_chip_amount::numeric(14,2), 2),
    pending_chips = pending_chips + p_chip_amount,
    wagered_chips = wagered_chips + p_chip_amount
  where id = v_entry.id
  returning * into v_entry;

  -- Record immutable wager with vig-adjusted implied_prob & derived american_odds
  insert into public.wagers (
    contest_id,
    entry_id,
    event_id,
    market_type,
    side,
    market_id,
    line,
    implied_prob,
    american_odds,
    chip_amount,
    status,
    idempotency_key
  )
  values (
    v_contest.id,
    v_entry.id,
    p_event_id,
    v_market_type,
    v_side,
    v_market_id,
    v_line,
    v_prob,
    v_american,
    p_chip_amount,
    'OPEN',
    p_idempotency_key
  )
  returning * into v_wager;

  -- Publish strictly anonymous live feed event (zero entry/user/wager identifiers)
  insert into public.bet_feed_events (
    contest_id,
    event_id,
    league,
    home_team,
    away_team,
    market_type,
    side,
    line,
    implied_prob,
    american_odds,
    chip_amount,
    placed_at
  )
  values (
    v_contest.id,
    p_event_id,
    v_odds_view.league,
    v_odds_view.home_team,
    v_odds_view.away_team,
    v_market_type,
    v_side,
    v_line,
    v_prob,
    v_american,
    p_chip_amount,
    v_wager.placed_at
  );

  return jsonb_build_object(
    'idempotent_replay', false,
    'wager', to_jsonb(v_wager),
    'available_chips', v_entry.available_chips,
    'pending_chips', v_entry.pending_chips,
    'wagered_chips', v_entry.wagered_chips,
    'burned_chips', v_entry.burned_chips,
    'locked_side', v_side,
    'market_total_chips', v_new_total_chips,
    'vig_pct', v_contest.vig_pct
  );
end;
$$;

revoke execute on function public.place_wager(uuid, text, text, text, integer, numeric, numeric, uuid) from public, anon;
grant execute on function public.place_wager(uuid, text, text, text, integer, numeric, numeric, uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 5) Updated Contest Leaderboard View (security_invoker = true) with Tie-Breakers
--    1. Highest live/final stack (available_chips + pending_chips)
--    2. Highest wagered_chips (PUSH included, VOID excluded)
--    3. Highest win % (WON / (WON + LOST), excluding PUSH/VOID)
--    4. Earliest timestamp of final winning wager placed
-- ----------------------------------------------------------------------------
drop view if exists public.contest_leaderboard;

create view public.contest_leaderboard
with (security_invoker = true) as
select
  e.contest_id,
  e.id as entry_id,
  e.user_id,
  coalesce(p.username, 'Player ' || left(e.user_id::text, 6)) as display_name,
  e.entry_number,
  e.status,
  e.starting_chips,
  e.available_chips,
  e.pending_chips,
  round(e.available_chips + e.pending_chips::numeric(14,2), 2) as total_stack,
  e.wagered_chips,
  e.burned_chips,
  greatest(c.min_deployment_chips - e.wagered_chips, 0) as deployment_shortfall,
  e.won_count,
  e.lost_count,
  e.push_count,
  e.void_count,
  case
    when (e.won_count + e.lost_count) > 0
      then round(e.won_count::numeric / (e.won_count + e.lost_count), 4)
    else 0::numeric
  end as win_pct,
  e.last_winning_wager_placed_at,
  rank() over (
    partition by e.contest_id
    order by
      (e.available_chips + e.pending_chips::numeric(14,2)) desc,
      e.wagered_chips desc,
      case
        when (e.won_count + e.lost_count) > 0
          then e.won_count::numeric / (e.won_count + e.lost_count)
        else 0::numeric
      end desc,
      e.last_winning_wager_placed_at asc nulls last,
      e.created_at asc
  )::integer as current_rank,
  e.created_at,
  e.updated_at
from public.entries e
join public.contests c on c.id = e.contest_id
left join public.profiles p on p.id = e.user_id;

grant select on public.contest_leaderboard to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 6) Tip-Off Reveal & Field Exposure % RPCs (Option B: public.wagers stays
--    strictly owner-only; SECURITY DEFINER RPCs expose only locked/started games)
-- ----------------------------------------------------------------------------
create or replace function public.get_revealed_picks(
  p_contest_id uuid,
  p_event_id text default null
)
returns table (
  wager_id uuid,
  contest_id uuid,
  entry_id uuid,
  user_id uuid,
  display_name text,
  entry_number integer,
  event_id text,
  league text,
  home_team text,
  away_team text,
  starts_at timestamptz,
  game_status text,
  market_type text,
  side text,
  line numeric(6,2),
  implied_prob numeric(6,4),
  american_odds integer,
  chip_amount integer,
  status text,
  payout_chips numeric(14,2),
  placed_at timestamptz,
  settled_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    w.id as wager_id,
    w.contest_id,
    w.entry_id,
    e.user_id,
    coalesce(p.username, 'Player ' || left(e.user_id::text, 6)) as display_name,
    e.entry_number,
    w.event_id,
    g.league,
    g.home_team,
    g.away_team,
    g.starts_at,
    g.status as game_status,
    w.market_type,
    w.side,
    w.line,
    w.implied_prob,
    w.american_odds,
    w.chip_amount,
    w.status,
    w.payout_chips,
    w.placed_at,
    w.settled_at
  from public.wagers w
  join public.entries e on e.id = w.entry_id
  join public.games g on g.event_id = w.event_id
  left join public.odds_current_games o on o.event_id = w.event_id
  left join public.profiles p on p.id = e.user_id
  where w.contest_id = p_contest_id
    and (p_event_id is null or w.event_id = p_event_id)
    and (
      coalesce(o.is_locked, false) = true
      or g.status <> 'OPEN_PREGAME'
      or g.starts_at <= now()
    )
  order by g.starts_at asc, w.event_id asc, w.market_type asc, w.side asc, w.chip_amount desc, w.placed_at asc;
$$;

revoke execute on function public.get_revealed_picks(uuid, text) from public;
grant execute on function public.get_revealed_picks(uuid, text) to anon, authenticated, service_role;

create or replace function public.get_field_exposure(
  p_contest_id uuid,
  p_event_id text default null
)
returns table (
  contest_id uuid,
  event_id text,
  league text,
  home_team text,
  away_team text,
  starts_at timestamptz,
  game_status text,
  market_type text,
  side text,
  entry_count integer,
  total_chips integer,
  market_entry_count integer,
  market_total_chips integer,
  pct_of_market_entries numeric(5,2),
  pct_of_market_chips numeric(5,2),
  total_contest_entries integer,
  pct_of_contest_entries numeric(5,2)
)
language sql
stable
security definer
set search_path = ''
as $$
  with contest_totals as (
    select count(*)::integer as total_entries
    from public.entries
    where contest_id = p_contest_id
  ),
  locked_side_agg as (
    select
      w.contest_id,
      w.event_id,
      g.league,
      g.home_team,
      g.away_team,
      g.starts_at,
      g.status as game_status,
      w.market_type,
      w.side,
      count(distinct w.entry_id)::integer as entry_count,
      sum(w.chip_amount)::integer as total_chips
    from public.wagers w
    join public.games g on g.event_id = w.event_id
    left join public.odds_current_games o on o.event_id = w.event_id
    where w.contest_id = p_contest_id
      and (p_event_id is null or w.event_id = p_event_id)
      and (
        coalesce(o.is_locked, false) = true
        or g.status <> 'OPEN_PREGAME'
        or g.starts_at <= now()
      )
    group by
      w.contest_id, w.event_id, g.league, g.home_team, g.away_team,
      g.starts_at, g.status, w.market_type, w.side
  ),
  with_market_totals as (
    select
      l.*,
      sum(l.entry_count) over (partition by l.event_id, l.market_type)::integer as market_entry_count,
      sum(l.total_chips) over (partition by l.event_id, l.market_type)::integer as market_total_chips,
      ct.total_entries as total_contest_entries
    from locked_side_agg l
    cross join contest_totals ct
  )
  select
    contest_id,
    event_id,
    league,
    home_team,
    away_team,
    starts_at,
    game_status,
    market_type,
    side,
    entry_count,
    total_chips,
    market_entry_count,
    market_total_chips,
    case when market_entry_count > 0
      then round((entry_count::numeric / market_entry_count) * 100, 2)
      else 0::numeric(5,2)
    end as pct_of_market_entries,
    case when market_total_chips > 0
      then round((total_chips::numeric / market_total_chips) * 100, 2)
      else 0::numeric(5,2)
    end as pct_of_market_chips,
    total_contest_entries,
    case when total_contest_entries > 0
      then round((entry_count::numeric / total_contest_entries) * 100, 2)
      else 0::numeric(5,2)
    end as pct_of_contest_entries
  from with_market_totals
  order by starts_at asc, event_id asc, market_type asc, side asc;
$$;

revoke execute on function public.get_field_exposure(uuid, text) from public;
grant execute on function public.get_field_exposure(uuid, text) to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 7) Auto-Settlement RPC (grades OPEN wagers, immediate rollover, PUSH keeps
--    wagered_chips, VOID decrements wagered_chips; service_role only)
-- ----------------------------------------------------------------------------
create or replace function public.settle_open_wagers(p_event_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_won_count integer := 0;
  v_lost_count integer := 0;
  v_push_count integer := 0;
  v_void_count integer := 0;
  v_entries_updated integer := 0;
  v_total_credited numeric(14,2) := 0;
begin
  -- Stage gradable OPEN wagers into a temp table within this transaction
  drop table if exists pg_temp.tmp_graded_wagers;
  create temp table tmp_graded_wagers (
    wager_id uuid primary key,
    entry_id uuid not null,
    chip_amount integer not null,
    placed_at timestamptz not null,
    outcome text not null check (outcome in ('WON', 'LOST', 'PUSH', 'VOID')),
    payout_chips numeric(14,2) not null
  ) on commit drop;

  insert into tmp_graded_wagers (wager_id, entry_id, chip_amount, placed_at, outcome, payout_chips)
  select
    g.wager_id,
    g.entry_id,
    g.chip_amount,
    g.placed_at,
    g.outcome,
    case g.outcome
      when 'WON'  then round(g.chip_amount::numeric / g.implied_prob, 2)::numeric(14,2)
      when 'LOST' then 0.00::numeric(14,2)
      when 'PUSH' then g.chip_amount::numeric(14,2)
      when 'VOID' then g.chip_amount::numeric(14,2)
    end as payout_chips
  from (
    select
      w.id as wager_id,
      w.entry_id,
      w.chip_amount,
      w.implied_prob,
      w.placed_at,
      case
        -- Canceled / postponed / explicitly voided games or markets -> VOID
        when gm.status in ('CANCELED', 'CANCELLED', 'POSTPONED', 'VOID')
             or (w.market_type = 'MONEY' and gm.ml_result = 'VOID')
             or (w.market_type = 'SPREAD' and gm.spread_result = 'VOID')
             or (w.market_type = 'TOTAL' and gm.total_result = 'VOID')
          then 'VOID'

        -- Final scores present -> grade against each wager's individual locked line
        when s.score_status = 'POST' and s.home_score is not null and s.away_score is not null then
          case w.market_type
            when 'MONEY' then
              case
                when s.home_score > s.away_score then case when w.side = 'HOME' then 'WON' else 'LOST' end
                when s.away_score > s.home_score then case when w.side = 'AWAY' then 'WON' else 'LOST' end
                else 'PUSH'
              end
            when 'SPREAD' then
              case
                when w.line is null then null
                when (s.home_score::numeric + w.line) > s.away_score::numeric then case when w.side = 'HOME' then 'WON' else 'LOST' end
                when (s.home_score::numeric + w.line) < s.away_score::numeric then case when w.side = 'AWAY' then 'WON' else 'LOST' end
                else 'PUSH'
              end
            when 'TOTAL' then
              case
                when w.line is null then null
                when (s.home_score + s.away_score)::numeric > w.line then case when w.side = 'OVER' then 'WON' else 'LOST' end
                when (s.home_score + s.away_score)::numeric < w.line then case when w.side = 'UNDER' then 'WON' else 'LOST' end
                else 'PUSH'
              end
            else null
          end

        else null
      end as outcome
    from public.wagers w
    join public.games gm on gm.event_id = w.event_id
    left join public.game_scores s on s.event_id = w.event_id
    where w.status = 'OPEN'
      and (p_event_id is null or w.event_id = p_event_id)
  ) g
  where g.outcome is not null;

  if not exists (select 1 from tmp_graded_wagers) then
    return jsonb_build_object(
      'settled_count', 0,
      'won', 0,
      'lost', 0,
      'push', 0,
      'void', 0,
      'entries_updated', 0,
      'total_credited', 0
    );
  end if;

  -- Lock affected entries in deterministic ID order to avoid deadlocks with place_wager
  perform 1
  from public.entries e
  where e.id in (select distinct entry_id from tmp_graded_wagers)
  order by e.id
  for update;

  -- Lock target OPEN wagers in deterministic ID order, then drop any raced rows
  perform 1
  from public.wagers w
  join tmp_graded_wagers tg on tg.wager_id = w.id
  where w.status = 'OPEN'
  order by w.id
  for update of w;

  delete from tmp_graded_wagers tg
  where not exists (
    select 1
    from public.wagers w
    where w.id = tg.wager_id
      and w.status = 'OPEN'
  );

  if not exists (select 1 from tmp_graded_wagers) then
    return jsonb_build_object(
      'settled_count', 0,
      'won', 0,
      'lost', 0,
      'push', 0,
      'void', 0,
      'entries_updated', 0,
      'total_credited', 0
    );
  end if;

  -- Transition OPEN wagers to final immutable state
  update public.wagers w
  set
    status = tg.outcome,
    payout_chips = tg.payout_chips,
    settled_at = v_now
  from tmp_graded_wagers tg
  where w.id = tg.wager_id
    and w.status = 'OPEN';

  -- Aggregate bankroll & counter deltas per entry
  with deltas as (
    select
      entry_id,
      coalesce(sum(payout_chips), 0)::numeric(14,2) as credit_chips,
      coalesce(sum(chip_amount), 0)::integer as settled_chips,
      coalesce(sum(chip_amount) filter (where outcome = 'VOID'), 0)::integer as void_chips,
      count(*) filter (where outcome = 'WON')::integer as won_delta,
      count(*) filter (where outcome = 'LOST')::integer as lost_delta,
      count(*) filter (where outcome = 'PUSH')::integer as push_delta,
      count(*) filter (where outcome = 'VOID')::integer as void_delta,
      max(placed_at) filter (where outcome = 'WON') as max_win_placed_at
    from tmp_graded_wagers
    group by entry_id
  )
  update public.entries e
  set
    available_chips = round(e.available_chips + d.credit_chips, 2),
    pending_chips = greatest(e.pending_chips - d.settled_chips, 0),
    wagered_chips = greatest(e.wagered_chips - d.void_chips, 0),
    won_count = e.won_count + d.won_delta,
    lost_count = e.lost_count + d.lost_delta,
    push_count = e.push_count + d.push_delta,
    void_count = e.void_count + d.void_delta,
    last_winning_wager_placed_at = case
      when d.max_win_placed_at is null then e.last_winning_wager_placed_at
      when e.last_winning_wager_placed_at is null then d.max_win_placed_at
      else greatest(e.last_winning_wager_placed_at, d.max_win_placed_at)
    end
  from deltas d
  where e.id = d.entry_id;

  get diagnostics v_entries_updated = row_count;

  select
    count(*) filter (where outcome = 'WON')::integer,
    count(*) filter (where outcome = 'LOST')::integer,
    count(*) filter (where outcome = 'PUSH')::integer,
    count(*) filter (where outcome = 'VOID')::integer,
    coalesce(sum(payout_chips), 0)::numeric(14,2)
  into
    v_won_count,
    v_lost_count,
    v_push_count,
    v_void_count,
    v_total_credited
  from tmp_graded_wagers;

  return jsonb_build_object(
    'settled_count', v_won_count + v_lost_count + v_push_count + v_void_count,
    'won', v_won_count,
    'lost', v_lost_count,
    'push', v_push_count,
    'void', v_void_count,
    'entries_updated', v_entries_updated,
    'total_credited', v_total_credited
  );
end;
$$;

revoke execute on function public.settle_open_wagers(text) from public, anon, authenticated;
grant execute on function public.settle_open_wagers(text) to service_role;

-- ----------------------------------------------------------------------------
-- 8) 12k Minimum-Deployment Burn RPC (one-time when final non-void game locks;
--    late post-lock VOIDs do NOT retroactively penalize players)
-- ----------------------------------------------------------------------------
create or replace function public.apply_contest_deployment_burn(p_contest_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_contest record;
  v_total_eligible integer;
  v_unstarted_count integer;
  v_contests_burned integer := 0;
  v_entries_burned integer := 0;
  v_total_burned_chips integer := 0;
  v_batch_entries integer;
  v_batch_chips integer;
begin
  for v_contest in
    select *
    from public.contests
    where status in ('OPEN', 'LOCKED')
      and deployment_burn_applied_at is null
      and (p_contest_id is null or id = p_contest_id)
    order by id
    for update
  loop
    select
      count(*)::integer,
      count(*) filter (
        where not (
          coalesce(o.is_locked, false) = true
          or g.status <> 'OPEN_PREGAME'
          or g.starts_at <= v_now
        )
      )::integer
    into v_total_eligible, v_unstarted_count
    from public.games g
    left join public.odds_current_games o on o.event_id = g.event_id
    where g.slate_date = v_contest.slate_date
      and (v_contest.allowed_leagues is null or g.league = any(v_contest.allowed_leagues))
      and g.status not in ('CANCELED', 'CANCELLED', 'POSTPONED', 'VOID');

    -- Only burn once at least 1 eligible non-void game exists and ALL of them have locked/started
    if v_total_eligible > 0 and v_unstarted_count = 0 then
      -- Lock active entries in deterministic order
      perform 1
      from public.entries
      where contest_id = v_contest.id
        and status = 'ACTIVE'
      order by id
      for update;

      with to_burn as (
        select
          id,
          least(
            greatest(v_contest.min_deployment_chips - wagered_chips, 0)::numeric(14,2),
            available_chips
          ) as burn_amount
        from public.entries
        where contest_id = v_contest.id
          and status = 'ACTIVE'
          and wagered_chips < v_contest.min_deployment_chips
          and available_chips > 0
      ),
      updated as (
        update public.entries e
        set
          available_chips = round(e.available_chips - tb.burn_amount, 2),
          burned_chips = e.burned_chips + floor(tb.burn_amount)::integer
        from to_burn tb
        where e.id = tb.id
        returning floor(tb.burn_amount)::integer as burned
      )
      select
        count(*)::integer,
        coalesce(sum(burned), 0)::integer
      into v_batch_entries, v_batch_chips
      from updated;

      update public.contests
      set
        status = 'LOCKED',
        deployment_burn_applied_at = v_now
      where id = v_contest.id;

      v_contests_burned := v_contests_burned + 1;
      v_entries_burned := v_entries_burned + coalesce(v_batch_entries, 0);
      v_total_burned_chips := v_total_burned_chips + coalesce(v_batch_chips, 0);
    end if;
  end loop;

  return jsonb_build_object(
    'contests_processed', v_contests_burned,
    'entries_burned', v_entries_burned,
    'total_burned_chips', v_total_burned_chips
  );
end;
$$;

revoke execute on function public.apply_contest_deployment_burn(uuid) from public, anon, authenticated;
grant execute on function public.apply_contest_deployment_burn(uuid) to service_role;

-- ----------------------------------------------------------------------------
-- 9) Contest Finalization RPC (transitions locked contests with 0 OPEN wagers)
-- ----------------------------------------------------------------------------
create or replace function public.finalize_settled_contests()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_contest record;
  v_contests_settled integer := 0;
  v_entries_settled integer := 0;
  v_batch_entries integer;
begin
  for v_contest in
    select c.id
    from public.contests c
    where c.status in ('OPEN', 'LOCKED')
      and c.deployment_burn_applied_at is not null
      and not exists (
        select 1
        from public.wagers w
        where w.contest_id = c.id
          and w.status = 'OPEN'
      )
    order by c.id
    for update
  loop
    update public.entries
    set status = 'SETTLED'
    where contest_id = v_contest.id
      and status = 'ACTIVE';

    get diagnostics v_batch_entries = row_count;

    update public.contests
    set
      status = 'SETTLED',
      settled_at = v_now
    where id = v_contest.id;

    v_contests_settled := v_contests_settled + 1;
    v_entries_settled := v_entries_settled + coalesce(v_batch_entries, 0);
  end loop;

  return jsonb_build_object(
    'contests_settled', v_contests_settled,
    'entries_settled', v_entries_settled
  );
end;
$$;

revoke execute on function public.finalize_settled_contests() from public, anon, authenticated;
grant execute on function public.finalize_settled_contests() to service_role;

-- ----------------------------------------------------------------------------
-- 10) Wrapper Tick RPC + 1-Minute pg_cron Job
-- ----------------------------------------------------------------------------
create or replace function public.run_tournament_settlement_tick()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settlement jsonb;
  v_burn jsonb;
  v_finalization jsonb;
begin
  v_settlement := public.settle_open_wagers(null);
  v_burn := public.apply_contest_deployment_burn(null);
  v_finalization := public.finalize_settled_contests();

  return jsonb_build_object(
    'settlement', v_settlement,
    'burn', v_burn,
    'finalization', v_finalization,
    'ran_at', now()
  );
end;
$$;

revoke execute on function public.run_tournament_settlement_tick() from public, anon, authenticated;
grant execute on function public.run_tournament_settlement_tick() to service_role;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'process-tournament-settlements') then
    perform cron.unschedule('process-tournament-settlements');
  end if;

  perform cron.schedule(
    'process-tournament-settlements',
    '* * * * *',
    $cron$
    select public.run_tournament_settlement_tick();
    $cron$
  );
end $$;
