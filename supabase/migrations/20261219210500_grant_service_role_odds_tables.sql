grant select, insert, update, delete on public.odds_current_games to service_role;
grant select, insert, update, delete on public.odds_line_snapshots to service_role;
grant usage, select on sequence public.odds_line_snapshots_id_seq to service_role;
