-- Helper function: compute slate_date where any game before 4:00 AM America/New_York
-- belongs to the previous calendar day's slate.
create or replace function public.compute_slate_date(ts timestamptz)
returns date
language sql
immutable
security invoker
set search_path = ''
as $$
  select ((ts at time zone 'America/New_York') - interval '4 hours')::date;
$$;

-- Helper function: probability (0, 1) -> American odds integer
create or replace function public.prob_to_american(p numeric)
returns integer
language sql
immutable
security invoker
set search_path = ''
as $$
  select case
    when p is null or p <= 0 or p >= 1 then null
    when p >= 0.5 then (-round(100.0 * p / (1.0 - p)))::integer
    else round(100.0 * (1.0 - p) / p)::integer
  end;
$$;

-- 1) Master game lifecycle & settlement table (decoupled from pre-game odds)
create table if not exists public.games (
  event_id text primary key,
  league text not null,
  sport text,
  description text,
  home_team text not null,
  away_team text not null,
  home_competitor_id text,
  away_competitor_id text,
  starts_at timestamptz not null,
  original_starts_at timestamptz not null,
  slate_date date not null,
  status text not null default 'OPEN_PREGAME',
  went_live_at timestamptz,
  final_at timestamptz,
  cancelled_at timestamptz,
  postponed_at timestamptz,
  sr_id text,
  oo_id text,
  espn_event_id text,
  ml_market_id text,
  spread_market_id text,
  total_market_id text,
  ml_result text check (ml_result is null or ml_result in ('HOME_WIN', 'AWAY_WIN', 'PUSH', 'VOID', 'FMV')),
  ml_settled_at timestamptz,
  spread_result text check (spread_result is null or spread_result in ('HOME_WIN', 'AWAY_WIN', 'PUSH', 'VOID', 'FMV')),
  spread_settled_at timestamptz,
  total_result text check (total_result is null or total_result in ('OVER_WIN', 'UNDER_WIN', 'PUSH', 'VOID', 'FMV')),
  total_settled_at timestamptz,
  is_settled boolean not null default false,
  last_lifecycle_check_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_games_slate_league_starts
  on public.games (slate_date, league, starts_at);

create index if not exists idx_games_league_starts
  on public.games (league, starts_at);

create index if not exists idx_games_active_tracking
  on public.games (starts_at)
  where is_settled = false;

create index if not exists idx_games_espn_event_id
  on public.games (espn_event_id)
  where espn_event_id is not null;

-- 2) Extend odds_current_games with slate_date, ml_market_id, and per-market freshness timestamps
alter table public.odds_current_games
  add column if not exists slate_date date,
  add column if not exists ml_market_id text,
  add column if not exists ml_confirmed_at timestamptz,
  add column if not exists spread_confirmed_at timestamptz,
  add column if not exists total_confirmed_at timestamptz;

update public.odds_current_games
set
  slate_date = public.compute_slate_date(starts_at),
  ml_confirmed_at = case when ml_home_prob is not null then coalesce(ml_confirmed_at, updated_at) else ml_confirmed_at end,
  spread_confirmed_at = case when spread_line is not null then coalesce(spread_confirmed_at, updated_at) else spread_confirmed_at end,
  total_confirmed_at = case when total_line is not null then coalesce(total_confirmed_at, updated_at) else total_confirmed_at end
where slate_date is null
   or (ml_home_prob is not null and ml_confirmed_at is null)
   or (spread_line is not null and spread_confirmed_at is null)
   or (total_line is not null and total_confirmed_at is null);

create index if not exists idx_odds_current_games_slate_league
  on public.odds_current_games (slate_date, league, starts_at);

create or replace function public.enforce_odds_closing_line_lock()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.slate_date is null and new.starts_at is not null then
    new.slate_date := public.compute_slate_date(new.starts_at);
  end if;

  if old.is_locked then
    new.is_locked := true;
    new.locked_at := coalesce(old.locked_at, now());
    new.ml_home_prob := old.ml_home_prob;
    new.ml_away_prob := old.ml_away_prob;
    new.ml_market_id := old.ml_market_id;
    new.ml_confirmed_at := old.ml_confirmed_at;
    new.spread_line := old.spread_line;
    new.spread_home_prob := old.spread_home_prob;
    new.spread_away_prob := old.spread_away_prob;
    new.spread_market_id := old.spread_market_id;
    new.spread_confirmed_at := old.spread_confirmed_at;
    new.total_line := old.total_line;
    new.total_over_prob := old.total_over_prob;
    new.total_under_prob := old.total_under_prob;
    new.total_market_id := old.total_market_id;
    new.total_confirmed_at := old.total_confirmed_at;
  elsif new.is_locked and new.locked_at is null then
    new.locked_at := now();
  end if;
  return new;
end;
$$;

insert into public.games (
  event_id, league, home_team, away_team, starts_at, original_starts_at,
  slate_date, status, ml_market_id, spread_market_id, total_market_id,
  created_at, updated_at
)
select
  event_id,
  league,
  home_team,
  away_team,
  starts_at,
  starts_at,
  coalesce(slate_date, public.compute_slate_date(starts_at)),
  status,
  ml_market_id,
  spread_market_id,
  total_market_id,
  updated_at,
  updated_at
from public.odds_current_games
on conflict (event_id) do nothing;

-- 3) Live scores table (fed by ESPN for now, provider-agnostic schema)
create table if not exists public.game_scores (
  event_id text primary key references public.games (event_id) on delete cascade,
  source text not null default 'espn',
  source_event_id text,
  league text not null,
  score_status text not null default 'PRE',
  status_detail text,
  period integer,
  clock text,
  home_score integer,
  away_score integer,
  home_team_abbr text,
  away_team_abbr text,
  source_updated_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_game_scores_league_status
  on public.game_scores (league, score_status);

-- 4) Sync observability log table
create table if not exists public.sync_runs (
  id bigint generated always as identity primary key,
  job_name text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  duration_ms integer,
  ok boolean not null,
  http_status integer,
  summary jsonb,
  error_message text
);

create index if not exists idx_sync_runs_job_started
  on public.sync_runs (job_name, started_at desc);

-- 5) Row Level Security & explicit grants on all new tables
alter table public.games enable row level security;
alter table public.game_scores enable row level security;
alter table public.sync_runs enable row level security;

revoke insert, update, delete, truncate on public.games, public.game_scores, public.sync_runs from anon, authenticated;
grant select on public.games, public.game_scores to anon, authenticated;
grant select, insert, update, delete on public.games, public.game_scores, public.sync_runs to service_role;
grant usage, select on sequence public.sync_runs_id_seq to service_role;

drop policy if exists "Allow public read of games" on public.games;
create policy "Allow public read of games"
  on public.games for select to anon, authenticated using (true);

drop policy if exists "Allow public read of game_scores" on public.game_scores;
create policy "Allow public read of game_scores"
  on public.game_scores for select to anon, authenticated using (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'games'
  ) then
    alter publication supabase_realtime add table public.games;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'game_scores'
  ) then
    alter publication supabase_realtime add table public.game_scores;
  end if;
end $$;

-- 6) App-facing odds view with 5-minute stale-line hiding & explicit availability flags
drop view if exists public.app_games_board;
drop view if exists public.odds_current_games_american;

create view public.odds_current_games_american
with (security_invoker = true) as
with base as (
  select
    o.*,
    coalesce(g.status, o.status) as live_status,
    coalesce(o.slate_date, g.slate_date, public.compute_slate_date(o.starts_at)) as eff_slate_date,
    coalesce(g.status, o.status) in ('CANCELED', 'CANCELLED', 'POSTPONED', 'VOID') as is_voided_game,
    (not o.is_locked) and (o.ml_home_prob is not null) and (o.ml_confirmed_at is null or now() - o.ml_confirmed_at > interval '5 minutes') as ml_is_stale,
    (not o.is_locked) and (o.spread_line is not null) and (o.spread_confirmed_at is null or now() - o.spread_confirmed_at > interval '5 minutes') as spread_is_stale,
    (not o.is_locked) and (o.total_line is not null) and (o.total_confirmed_at is null or now() - o.total_confirmed_at > interval '5 minutes') as total_is_stale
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

  case when is_voided_game or (not is_locked and ml_is_stale) then null else ml_home_prob end as ml_home_prob,
  case when is_voided_game or (not is_locked and ml_is_stale) then null else public.prob_to_american(ml_home_prob) end as ml_home_american,
  case when is_voided_game or (not is_locked and ml_is_stale) then null else ml_away_prob end as ml_away_prob,
  case when is_voided_game or (not is_locked and ml_is_stale) then null else public.prob_to_american(ml_away_prob) end as ml_away_american,
  ml_market_id,
  ml_confirmed_at,
  ml_is_stale,
  (not is_locked and not is_voided_game and live_status = 'OPEN_PREGAME' and starts_at > now() and ml_home_prob is not null and not ml_is_stale) as ml_is_available,

  case when is_voided_game or (not is_locked and spread_is_stale) then null else spread_line end as spread_line,
  case when is_voided_game or (not is_locked and spread_is_stale) then null else spread_home_prob end as spread_home_prob,
  case when is_voided_game or (not is_locked and spread_is_stale) then null else public.prob_to_american(spread_home_prob) end as spread_home_american,
  case when is_voided_game or (not is_locked and spread_is_stale) then null else spread_away_prob end as spread_away_prob,
  case when is_voided_game or (not is_locked and spread_is_stale) then null else public.prob_to_american(spread_away_prob) end as spread_away_american,
  spread_market_id,
  spread_confirmed_at,
  spread_is_stale,
  (not is_locked and not is_voided_game and live_status = 'OPEN_PREGAME' and starts_at > now() and spread_line is not null and not spread_is_stale) as spread_is_available,

  case when is_voided_game or (not is_locked and total_is_stale) then null else total_line end as total_line,
  case when is_voided_game or (not is_locked and total_is_stale) then null else total_over_prob end as total_over_prob,
  case when is_voided_game or (not is_locked and total_is_stale) then null else public.prob_to_american(total_over_prob) end as total_over_american,
  case when is_voided_game or (not is_locked and total_is_stale) then null else total_under_prob end as total_under_prob,
  case when is_voided_game or (not is_locked and total_is_stale) then null else public.prob_to_american(total_under_prob) end as total_under_american,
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

-- 7) Unified app board view
create view public.app_games_board
with (security_invoker = true) as
select
  g.event_id,
  g.league,
  g.slate_date,
  g.starts_at,
  g.original_starts_at,
  g.status,
  g.home_team,
  g.away_team,
  g.went_live_at,
  g.final_at,
  g.cancelled_at,
  g.postponed_at,
  g.is_settled,
  o.is_locked,
  o.locked_at,
  o.ml_home_prob,
  o.ml_home_american,
  o.ml_away_prob,
  o.ml_away_american,
  o.ml_confirmed_at,
  o.ml_is_stale,
  o.ml_is_available,
  o.spread_line,
  o.spread_home_prob,
  o.spread_home_american,
  o.spread_away_prob,
  o.spread_away_american,
  o.spread_confirmed_at,
  o.spread_is_stale,
  o.spread_is_available,
  o.total_line,
  o.total_over_prob,
  o.total_over_american,
  o.total_under_prob,
  o.total_under_american,
  o.total_confirmed_at,
  o.total_is_stale,
  o.total_is_available,
  s.source as score_source,
  s.score_status,
  s.status_detail as score_detail,
  s.period as score_period,
  s.clock as score_clock,
  s.home_score,
  s.away_score,
  s.home_team_abbr,
  s.away_team_abbr,
  s.updated_at as score_updated_at,
  g.ml_result,
  g.ml_settled_at,
  g.spread_result,
  g.spread_settled_at,
  g.total_result,
  g.total_settled_at,
  g.sr_id,
  g.oo_id,
  g.espn_event_id
from public.games g
left join public.odds_current_games_american o on o.event_id = g.event_id
left join public.game_scores s on s.event_id = g.event_id;

grant select on public.app_games_board to anon, authenticated, service_role;

-- 8) Pipeline monitoring view (service_role only)
create or replace view public.pipeline_health
with (security_invoker = true) as
with latest_runs as (
  select distinct on (job_name)
    job_name,
    started_at as last_started_at,
    finished_at as last_finished_at,
    duration_ms as last_duration_ms,
    ok as last_ok,
    http_status as last_http_status,
    error_message as last_error,
    round(extract(epoch from (now() - started_at)))::integer as seconds_since_last_run
  from public.sync_runs
  order by job_name, started_at desc
),
stuck_games as (
  select count(*)::integer as stuck_live_games
  from public.games
  where is_settled = false
    and status in ('OPEN_INGAME', 'DELAYED')
    and coalesce(went_live_at, starts_at) < now() - interval '6 hours'
)
select
  r.job_name,
  r.last_started_at,
  r.last_finished_at,
  r.last_duration_ms,
  r.last_ok,
  r.last_http_status,
  r.seconds_since_last_run,
  (r.last_ok and r.seconds_since_last_run <= 300) as is_healthy,
  r.last_error,
  sg.stuck_live_games
from latest_runs r
cross join stuck_games sg;

revoke all on public.pipeline_health from anon, authenticated;
grant select on public.pipeline_health to service_role;
