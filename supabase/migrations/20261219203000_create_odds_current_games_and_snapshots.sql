-- Live, app-facing current/upcoming odds cache (one row per event)
create table if not exists public.odds_current_games (
  event_id text primary key,
  league text not null,
  starts_at timestamptz not null,
  status text not null,
  home_team text not null,
  away_team text not null,
  ml_home_prob numeric(6,4) check (ml_home_prob is null or (ml_home_prob >= 0 and ml_home_prob <= 1)),
  ml_away_prob numeric(6,4) check (ml_away_prob is null or (ml_away_prob >= 0 and ml_away_prob <= 1)),
  spread_line numeric(6,2),
  spread_home_prob numeric(6,4) check (spread_home_prob is null or (spread_home_prob >= 0 and spread_home_prob <= 1)),
  spread_away_prob numeric(6,4) check (spread_away_prob is null or (spread_away_prob >= 0 and spread_away_prob <= 1)),
  spread_market_id text,
  total_line numeric(6,2),
  total_over_prob numeric(6,4) check (total_over_prob is null or (total_over_prob >= 0 and total_over_prob <= 1)),
  total_under_prob numeric(6,4) check (total_under_prob is null or (total_under_prob >= 0 and total_under_prob <= 1)),
  total_market_id text,
  source_updated_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_odds_current_games_league_starts_at
  on public.odds_current_games (league, starts_at);

-- Optional append-only historical line snapshots (keeps live read table compact)
create table if not exists public.odds_line_snapshots (
  id bigint generated always as identity primary key,
  event_id text not null references public.odds_current_games (event_id) on delete cascade,
  league text not null,
  status text not null,
  ml_home_prob numeric(6,4) check (ml_home_prob is null or (ml_home_prob >= 0 and ml_home_prob <= 1)),
  ml_away_prob numeric(6,4) check (ml_away_prob is null or (ml_away_prob >= 0 and ml_away_prob <= 1)),
  spread_line numeric(6,2),
  spread_home_prob numeric(6,4) check (spread_home_prob is null or (spread_home_prob >= 0 and spread_home_prob <= 1)),
  spread_away_prob numeric(6,4) check (spread_away_prob is null or (spread_away_prob >= 0 and spread_away_prob <= 1)),
  spread_market_id text,
  total_line numeric(6,2),
  total_over_prob numeric(6,4) check (total_over_prob is null or (total_over_prob >= 0 and total_over_prob <= 1)),
  total_under_prob numeric(6,4) check (total_under_prob is null or (total_under_prob >= 0 and total_under_prob <= 1)),
  total_market_id text,
  source_updated_at timestamptz,
  captured_at timestamptz not null default now()
);

create index if not exists idx_odds_line_snapshots_event_captured
  on public.odds_line_snapshots (event_id, captured_at desc);

create index if not exists idx_odds_line_snapshots_league_captured
  on public.odds_line_snapshots (league, captured_at desc);

-- Enable Row Level Security (public read-only; writes only via service_role Edge Function)
alter table public.odds_current_games enable row level security;
alter table public.odds_line_snapshots enable row level security;

revoke insert, update, delete, truncate on public.odds_current_games from anon, authenticated;
revoke insert, update, delete, truncate on public.odds_line_snapshots from anon, authenticated;
grant select on public.odds_current_games to anon, authenticated;
grant select on public.odds_line_snapshots to anon, authenticated;

drop policy if exists "Allow public read of odds_current_games" on public.odds_current_games;
create policy "Allow public read of odds_current_games"
  on public.odds_current_games
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public read of odds_line_snapshots" on public.odds_line_snapshots;
create policy "Allow public read of odds_line_snapshots"
  on public.odds_line_snapshots
  for select
  to anon, authenticated
  using (true);

-- Enable Supabase Realtime on the live read table
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'odds_current_games'
  ) then
    alter publication supabase_realtime add table public.odds_current_games;
  end if;
end $$;
