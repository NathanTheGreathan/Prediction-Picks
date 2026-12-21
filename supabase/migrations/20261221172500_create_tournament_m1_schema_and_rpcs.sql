-- ============================================================================
-- Milestone 1: Daily Tournament Core Schema, Anti-Hedging Locks, RPCs,
--              Anonymous Live Bet Feed, Leaderboard Readiness & 8 AM ET Cron
-- ============================================================================

-- Helper trigger function for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1) Profiles (minimal display name table for public leaderboards)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_profiles_username_len check (char_length(trim(username)) between 2 and 24)
);

create unique index if not exists uidx_profiles_username_lower
  on public.profiles (lower(username));

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert (id, username), update (username) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

drop policy if exists "Allow public read of profiles" on public.profiles;
create policy "Allow public read of profiles"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ----------------------------------------------------------------------------
-- 2) Contests (daily slate tournaments)
-- ----------------------------------------------------------------------------
create table if not exists public.contests (
  id uuid primary key default gen_random_uuid(),
  slate_date date not null,
  name text not null,
  status text not null default 'OPEN'
    check (status in ('UPCOMING', 'OPEN', 'LOCKED', 'SETTLED', 'CANCELLED')),
  allowed_leagues text[],
  starting_chips integer not null default 20000 check (starting_chips > 0),
  min_wager_chips integer not null default 1000 check (min_wager_chips > 0),
  max_wager_chips integer not null default 3000 check (max_wager_chips >= min_wager_chips),
  min_deployment_chips integer not null default 12000
    check (min_deployment_chips >= 0 and min_deployment_chips <= starting_chips),
  max_entries_per_user integer not null default 1 check (max_entries_per_user > 0),
  max_total_entries integer check (max_total_entries is null or max_total_entries > 0),
  entry_fee_cents integer not null default 0 check (entry_fee_cents >= 0),
  is_auto_created boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_contests_slate_status
  on public.contests (slate_date, status);

create unique index if not exists uidx_contests_auto_daily_slate
  on public.contests (slate_date)
  where is_auto_created = true;

drop trigger if exists trg_contests_updated_at on public.contests;
create trigger trg_contests_updated_at
  before update on public.contests
  for each row
  execute function public.set_updated_at();

alter table public.contests enable row level security;

revoke all on public.contests from anon, authenticated;
grant select on public.contests to anon, authenticated;
grant select, insert, update, delete on public.contests to service_role;

drop policy if exists "Allow public read of contests" on public.contests;
create policy "Allow public read of contests"
  on public.contests
  for select
  to anon, authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- 3) Entries (DFS-style separate stacks; chip stacks publicly readable)
-- ----------------------------------------------------------------------------
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests (id) on delete restrict,
  user_id uuid not null references auth.users (id) on delete restrict,
  entry_number integer not null default 1 check (entry_number > 0),
  status text not null default 'ACTIVE'
    check (status in ('ACTIVE', 'SETTLED', 'DISQUALIFIED')),
  starting_chips integer not null default 20000 check (starting_chips > 0),
  available_chips numeric(14,2) not null default 20000 check (available_chips >= 0),
  wagered_chips integer not null default 0 check (wagered_chips >= 0),
  burned_chips integer not null default 0 check (burned_chips >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_entries_contest_user_number unique (contest_id, user_id, entry_number)
);

create index if not exists idx_entries_contest_stack
  on public.entries (contest_id, available_chips desc, wagered_chips desc);

create index if not exists idx_entries_user_created
  on public.entries (user_id, created_at desc);

drop trigger if exists trg_entries_updated_at on public.entries;
create trigger trg_entries_updated_at
  before update on public.entries
  for each row
  execute function public.set_updated_at();

alter table public.entries enable row level security;

revoke all on public.entries from anon, authenticated;
grant select on public.entries to anon, authenticated;
grant select, insert, update, delete on public.entries to service_role;

drop policy if exists "Allow public read of entries" on public.entries;
create policy "Allow public read of entries"
  on public.entries
  for select
  to anon, authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- 4) Entry Market Locks (hard DB-level anti-hedging + cumulative chip tracking)
-- ----------------------------------------------------------------------------
create table if not exists public.entry_market_locks (
  entry_id uuid not null references public.entries (id) on delete restrict,
  event_id text not null references public.games (event_id) on delete restrict,
  market_type text not null check (market_type in ('MONEY', 'SPREAD', 'TOTAL')),
  locked_side text not null check (
    (market_type in ('MONEY', 'SPREAD') and locked_side in ('HOME', 'AWAY'))
    or (market_type = 'TOTAL' and locked_side in ('OVER', 'UNDER'))
  ),
  total_chips integer not null default 0 check (total_chips >= 0),
  first_wager_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (entry_id, event_id, market_type)
);

create index if not exists idx_entry_market_locks_event
  on public.entry_market_locks (event_id);

drop trigger if exists trg_entry_market_locks_updated_at on public.entry_market_locks;
create trigger trg_entry_market_locks_updated_at
  before update on public.entry_market_locks
  for each row
  execute function public.set_updated_at();

alter table public.entry_market_locks enable row level security;

revoke all on public.entry_market_locks from anon, authenticated;
grant select on public.entry_market_locks to authenticated;
grant select, insert, update, delete on public.entry_market_locks to service_role;

drop policy if exists "Owners can read own entry market locks" on public.entry_market_locks;
create policy "Owners can read own entry market locks"
  on public.entry_market_locks
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.entries e
      where e.id = entry_market_locks.entry_id
        and e.user_id = (select auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- 5) Wagers (private to owner pregame; immutable terms; 1 wager per event/market)
-- ----------------------------------------------------------------------------
create table if not exists public.wagers (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests (id) on delete restrict,
  entry_id uuid not null references public.entries (id) on delete restrict,
  event_id text not null references public.games (event_id) on delete restrict,
  market_type text not null check (market_type in ('MONEY', 'SPREAD', 'TOTAL')),
  side text not null check (
    (market_type in ('MONEY', 'SPREAD') and side in ('HOME', 'AWAY'))
    or (market_type = 'TOTAL' and side in ('OVER', 'UNDER'))
  ),
  market_id text,
  line numeric(6,2),
  implied_prob numeric(6,4) not null check (implied_prob > 0 and implied_prob < 1),
  american_odds integer not null,
  chip_amount integer not null check (chip_amount > 0),
  status text not null default 'OPEN'
    check (status in ('OPEN', 'WON', 'LOST', 'PUSH', 'VOID')),
  payout_chips numeric(14,2) check (payout_chips is null or payout_chips >= 0),
  idempotency_key uuid,
  placed_at timestamptz not null default now(),
  settled_at timestamptz,
  constraint uq_wagers_one_per_entry_event_market unique (entry_id, event_id, market_type)
);

create unique index if not exists uidx_wagers_entry_idempotency
  on public.wagers (entry_id, idempotency_key)
  where idempotency_key is not null;

create index if not exists idx_wagers_entry_placed
  on public.wagers (entry_id, placed_at desc);

create index if not exists idx_wagers_contest_event
  on public.wagers (contest_id, event_id);

create index if not exists idx_wagers_open_event
  on public.wagers (event_id)
  where status = 'OPEN';

-- Database-level immutability: all bets are final (no deletes, no edits to terms)
create or replace function public.enforce_wager_immutability()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Wagers cannot be deleted; all bets are final.'
      using errcode = '22023';
  end if;

  if new.id is distinct from old.id
     or new.contest_id is distinct from old.contest_id
     or new.entry_id is distinct from old.entry_id
     or new.event_id is distinct from old.event_id
     or new.market_type is distinct from old.market_type
     or new.side is distinct from old.side
     or new.market_id is distinct from old.market_id
     or new.line is distinct from old.line
     or new.implied_prob is distinct from old.implied_prob
     or new.american_odds is distinct from old.american_odds
     or new.chip_amount is distinct from old.chip_amount
     or new.idempotency_key is distinct from old.idempotency_key
     or new.placed_at is distinct from old.placed_at then
    raise exception 'Wager terms are immutable; all bets are final.'
      using errcode = '22023';
  end if;

  if old.status <> 'OPEN' then
    raise exception 'Settled wagers cannot be modified.'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_wager_immutability on public.wagers;
create trigger trg_enforce_wager_immutability
  before update or delete on public.wagers
  for each row
  execute function public.enforce_wager_immutability();

alter table public.wagers enable row level security;

revoke all on public.wagers from anon, authenticated;
grant select on public.wagers to authenticated;
grant select, insert, update on public.wagers to service_role;

drop policy if exists "Owners can read own wagers" on public.wagers;
create policy "Owners can read own wagers"
  on public.wagers
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.entries e
      where e.id = wagers.entry_id
        and e.user_id = (select auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- 6) Anonymous Live Bet Feed (isolated table; ZERO identifying columns)
-- ----------------------------------------------------------------------------
create table if not exists public.bet_feed_events (
  id bigint generated always as identity primary key,
  contest_id uuid not null references public.contests (id) on delete cascade,
  event_id text not null references public.games (event_id) on delete restrict,
  league text not null,
  home_team text not null,
  away_team text not null,
  market_type text not null check (market_type in ('MONEY', 'SPREAD', 'TOTAL')),
  side text not null check (
    (market_type in ('MONEY', 'SPREAD') and side in ('HOME', 'AWAY'))
    or (market_type = 'TOTAL' and side in ('OVER', 'UNDER'))
  ),
  line numeric(6,2),
  implied_prob numeric(6,4) not null check (implied_prob > 0 and implied_prob < 1),
  american_odds integer not null,
  chip_amount integer not null check (chip_amount > 0),
  placed_at timestamptz not null default now()
);

create index if not exists idx_bet_feed_events_contest_placed
  on public.bet_feed_events (contest_id, placed_at desc);

create index if not exists idx_bet_feed_events_event_placed
  on public.bet_feed_events (event_id, placed_at desc);

alter table public.bet_feed_events enable row level security;

revoke all on public.bet_feed_events from anon, authenticated;
grant select on public.bet_feed_events to anon, authenticated;
grant select, insert on public.bet_feed_events to service_role;
grant usage, select on sequence public.bet_feed_events_id_seq to service_role;

drop policy if exists "Allow public read of bet_feed_events" on public.bet_feed_events;
create policy "Allow public read of bet_feed_events"
  on public.bet_feed_events
  for select
  to anon, authenticated
  using (true);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'bet_feed_events'
  ) then
    alter publication supabase_realtime add table public.bet_feed_events;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 7) Public Contest Leaderboard View (security_invoker = true)
-- ----------------------------------------------------------------------------
create or replace view public.contest_leaderboard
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
  e.wagered_chips,
  e.burned_chips,
  greatest(c.min_deployment_chips - e.wagered_chips, 0) as deployment_shortfall,
  rank() over (
    partition by e.contest_id
    order by e.available_chips desc, e.wagered_chips desc, e.created_at asc
  )::integer as current_rank,
  e.created_at,
  e.updated_at
from public.entries e
join public.contests c on c.id = e.contest_id
left join public.profiles p on p.id = e.user_id;

grant select on public.contest_leaderboard to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 8) RPC: enter_contest (atomic entry creation with 20,000 starting chips)
-- ----------------------------------------------------------------------------
create or replace function public.enter_contest(p_contest_id uuid)
returns public.entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_contest public.contests%rowtype;
  v_user_entry_count integer;
  v_total_entry_count integer;
  v_next_entry_number integer;
  v_entry public.entries%rowtype;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED: You must be signed in to enter a contest.'
      using errcode = '42501';
  end if;

  select *
  into v_contest
  from public.contests
  where id = p_contest_id
  for update;

  if not found then
    raise exception 'CONTEST_NOT_FOUND: Contest does not exist.'
      using errcode = 'P0002';
  end if;

  if v_contest.status <> 'OPEN' then
    raise exception 'CONTEST_NOT_OPEN: Contest is not open for entries (status: %).', v_contest.status
      using errcode = '22023';
  end if;

  select count(*)::integer, coalesce(max(entry_number), 0)::integer + 1
  into v_user_entry_count, v_next_entry_number
  from public.entries
  where contest_id = p_contest_id
    and user_id = v_user_id;

  if v_user_entry_count >= v_contest.max_entries_per_user then
    raise exception 'MAX_ENTRIES_REACHED: Maximum of % entry/entries per user reached for this contest.', v_contest.max_entries_per_user
      using errcode = '22023';
  end if;

  if v_contest.max_total_entries is not null then
    select count(*)::integer
    into v_total_entry_count
    from public.entries
    where contest_id = p_contest_id;

    if v_total_entry_count >= v_contest.max_total_entries then
      raise exception 'CONTEST_FULL: Contest has reached its maximum capacity of % entries.', v_contest.max_total_entries
        using errcode = '22023';
    end if;
  end if;

  insert into public.entries (
    contest_id,
    user_id,
    entry_number,
    status,
    starting_chips,
    available_chips,
    wagered_chips,
    burned_chips
  )
  values (
    v_contest.id,
    v_user_id,
    v_next_entry_number,
    'ACTIVE',
    v_contest.starting_chips,
    v_contest.starting_chips::numeric(14,2),
    0,
    0
  )
  returning * into v_entry;

  return v_entry;
end;
$$;

revoke execute on function public.enter_contest(uuid) from public, anon;
grant execute on function public.enter_contest(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 9) RPC: place_wager (single ACID transaction: anti-hedge, limits, live feed)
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
  v_odds public.odds_current_games_american%rowtype;
  v_existing_wager public.wagers%rowtype;
  v_lock public.entry_market_locks%rowtype;
  v_market_is_available boolean;
  v_market_id text;
  v_line numeric(6,2);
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

  -- Fetch authoritative live odds and availability flags from the server view
  select *
  into v_odds
  from public.odds_current_games_american
  where event_id = p_event_id;

  if not found then
    raise exception 'EVENT_NOT_FOUND: Event % was not found on the live odds board.', p_event_id
      using errcode = 'P0002';
  end if;

  if v_odds.slate_date <> v_contest.slate_date then
    raise exception 'EVENT_NOT_IN_SLATE: Event slate date (%) does not match contest slate date (%).',
      v_odds.slate_date, v_contest.slate_date
      using errcode = '22023';
  end if;

  if v_contest.allowed_leagues is not null and not (v_odds.league = any(v_contest.allowed_leagues)) then
    raise exception 'LEAGUE_NOT_ALLOWED: League % is not eligible for this contest.', v_odds.league
      using errcode = '22023';
  end if;

  if v_market_type = 'MONEY' then
    v_market_is_available := coalesce(v_odds.ml_is_available, false);
    v_market_id := v_odds.ml_market_id;
    v_line := null;
    if v_side = 'HOME' then
      v_prob := v_odds.ml_home_prob;
      v_american := v_odds.ml_home_american;
    else
      v_prob := v_odds.ml_away_prob;
      v_american := v_odds.ml_away_american;
    end if;
  elsif v_market_type = 'SPREAD' then
    v_market_is_available := coalesce(v_odds.spread_is_available, false);
    v_market_id := v_odds.spread_market_id;
    v_line := v_odds.spread_line;
    if v_side = 'HOME' then
      v_prob := v_odds.spread_home_prob;
      v_american := v_odds.spread_home_american;
    else
      v_prob := v_odds.spread_away_prob;
      v_american := v_odds.spread_away_american;
    end if;
  else
    v_market_is_available := coalesce(v_odds.total_is_available, false);
    v_market_id := v_odds.total_market_id;
    v_line := v_odds.total_line;
    if v_side = 'OVER' then
      v_prob := v_odds.total_over_prob;
      v_american := v_odds.total_over_american;
    else
      v_prob := v_odds.total_under_prob;
      v_american := v_odds.total_under_american;
    end if;
  end if;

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

    -- Single wager per (entry_id, event_id, market_type) to prevent repeat bets at different odds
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

  -- Atomic bankroll debit (rounded to 0.01)
  update public.entries
  set
    available_chips = round(available_chips - p_chip_amount::numeric(14,2), 2),
    wagered_chips = wagered_chips + p_chip_amount
  where id = v_entry.id
  returning * into v_entry;

  -- Record immutable wager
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
    v_odds.league,
    v_odds.home_team,
    v_odds.away_team,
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
    'wagered_chips', v_entry.wagered_chips,
    'burned_chips', v_entry.burned_chips,
    'locked_side', v_side,
    'market_total_chips', v_new_total_chips
  );
end;
$$;

revoke execute on function public.place_wager(uuid, text, text, text, integer, numeric, numeric, uuid) from public, anon;
grant execute on function public.place_wager(uuid, text, text, text, integer, numeric, numeric, uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 10) Auto-create daily contest helper + 8:00 AM ET pg_cron job (DST-proof)
-- ----------------------------------------------------------------------------
create or replace function public.ensure_daily_contest(p_slate_date date default null)
returns public.contests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slate_date date := coalesce(p_slate_date, public.compute_slate_date(now()));
  v_contest public.contests%rowtype;
begin
  insert into public.contests (
    slate_date,
    name,
    status,
    allowed_leagues,
    starting_chips,
    min_wager_chips,
    max_wager_chips,
    min_deployment_chips,
    max_entries_per_user,
    entry_fee_cents,
    is_auto_created
  )
  values (
    v_slate_date,
    'Daily Tournament — ' || to_char(v_slate_date, 'Mon DD, YYYY'),
    'OPEN',
    null,
    20000,
    1000,
    3000,
    12000,
    1,
    0,
    true
  )
  on conflict (slate_date) where is_auto_created = true do nothing;

  select *
  into v_contest
  from public.contests
  where slate_date = v_slate_date
    and is_auto_created = true;

  return v_contest;
end;
$$;

revoke execute on function public.ensure_daily_contest(date) from public, anon, authenticated;
grant execute on function public.ensure_daily_contest(date) to service_role;

-- Schedule DST-proof 8:00 AM America/New_York daily contest creation
do $$
begin
  if exists (select 1 from cron.job where jobname = 'auto-create-daily-contest-8am-et') then
    perform cron.unschedule('auto-create-daily-contest-8am-et');
  end if;

  perform cron.schedule(
    'auto-create-daily-contest-8am-et',
    '0 12,13 * * *',
    $cron$
    select public.ensure_daily_contest()
    where extract(hour from (now() at time zone 'America/New_York')) = 8;
    $cron$
  );
end $$;
