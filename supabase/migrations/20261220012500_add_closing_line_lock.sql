-- Add permanent closing-line lock columns
alter table public.odds_current_games
  add column if not exists is_locked boolean not null default false,
  add column if not exists locked_at timestamptz;

-- Partial index for fast lookup of unlocked pre-game rows
create index if not exists idx_odds_current_games_unlocked
  on public.odds_current_games (starts_at)
  where is_locked = false;

-- Database-level safety net: once is_locked = true, ml_*, spread_*, and total_*
-- columns can NEVER be overwritten, while status/scores/timestamps stay updatable.
create or replace function public.enforce_odds_closing_line_lock()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.is_locked then
    new.is_locked := true;
    new.locked_at := coalesce(old.locked_at, now());
    new.ml_home_prob := old.ml_home_prob;
    new.ml_away_prob := old.ml_away_prob;
    new.spread_line := old.spread_line;
    new.spread_home_prob := old.spread_home_prob;
    new.spread_away_prob := old.spread_away_prob;
    new.spread_market_id := old.spread_market_id;
    new.total_line := old.total_line;
    new.total_over_prob := old.total_over_prob;
    new.total_under_prob := old.total_under_prob;
    new.total_market_id := old.total_market_id;
  elsif new.is_locked and new.locked_at is null then
    new.locked_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_odds_closing_line_lock on public.odds_current_games;
create trigger trg_enforce_odds_closing_line_lock
  before update on public.odds_current_games
  for each row
  execute function public.enforce_odds_closing_line_lock();

-- Immediately lock any already-started games currently in the table
update public.odds_current_games
set is_locked = true,
    locked_at = coalesce(locked_at, now())
where is_locked = false
  and starts_at <= now();
