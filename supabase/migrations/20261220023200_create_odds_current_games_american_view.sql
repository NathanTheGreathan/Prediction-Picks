-- Read-only view computing American odds on the fly (zero duplicated storage, respects RLS)
create or replace view public.odds_current_games_american
with (security_invoker = true) as
select
  event_id,
  league,
  starts_at,
  status,
  home_team,
  away_team,
  ml_home_prob,
  case
    when ml_home_prob is null or ml_home_prob <= 0 or ml_home_prob >= 1 then null
    when ml_home_prob >= 0.5 then (-round(100.0 * ml_home_prob / (1.0 - ml_home_prob)))::integer
    else round(100.0 * (1.0 - ml_home_prob) / ml_home_prob)::integer
  end as ml_home_american,
  ml_away_prob,
  case
    when ml_away_prob is null or ml_away_prob <= 0 or ml_away_prob >= 1 then null
    when ml_away_prob >= 0.5 then (-round(100.0 * ml_away_prob / (1.0 - ml_away_prob)))::integer
    else round(100.0 * (1.0 - ml_away_prob) / ml_away_prob)::integer
  end as ml_away_american,
  spread_line,
  spread_home_prob,
  case
    when spread_home_prob is null or spread_home_prob <= 0 or spread_home_prob >= 1 then null
    when spread_home_prob >= 0.5 then (-round(100.0 * spread_home_prob / (1.0 - spread_home_prob)))::integer
    else round(100.0 * (1.0 - spread_home_prob) / spread_home_prob)::integer
  end as spread_home_american,
  spread_away_prob,
  case
    when spread_away_prob is null or spread_away_prob <= 0 or spread_away_prob >= 1 then null
    when spread_away_prob >= 0.5 then (-round(100.0 * spread_away_prob / (1.0 - spread_away_prob)))::integer
    else round(100.0 * (1.0 - spread_away_prob) / spread_away_prob)::integer
  end as spread_away_american,
  spread_market_id,
  total_line,
  total_over_prob,
  case
    when total_over_prob is null or total_over_prob <= 0 or total_over_prob >= 1 then null
    when total_over_prob >= 0.5 then (-round(100.0 * total_over_prob / (1.0 - total_over_prob)))::integer
    else round(100.0 * (1.0 - total_over_prob) / total_over_prob)::integer
  end as total_over_american,
  total_under_prob,
  case
    when total_under_prob is null or total_under_prob <= 0 or total_under_prob >= 1 then null
    when total_under_prob >= 0.5 then (-round(100.0 * total_under_prob / (1.0 - total_under_prob)))::integer
    else round(100.0 * (1.0 - total_under_prob) / total_under_prob)::integer
  end as total_under_american,
  total_market_id,
  is_locked,
  locked_at,
  source_updated_at,
  updated_at
from public.odds_current_games;

grant select on public.odds_current_games_american to anon, authenticated, service_role;
