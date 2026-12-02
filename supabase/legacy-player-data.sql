-- Optional setup for the original JSON payload contract. Inspect the existing
-- project first. Existing relations and policies are deliberately left alone.
begin;
do $setup$
begin
  if to_regclass('public.mufroverse_player_data') is null then
    create table public.mufroverse_player_data (
      user_id uuid primary key references auth.users(id) on delete cascade,
      payload jsonb not null default '{}'::jsonb,
      updated_at timestamptz not null default now()
    );
    alter table public.mufroverse_player_data enable row level security;
    revoke all on public.mufroverse_player_data from public, anon, authenticated;
    grant select, insert, update on public.mufroverse_player_data to authenticated;
    create policy own_read on public.mufroverse_player_data for select to authenticated using (user_id=(select auth.uid()));
    create policy own_insert on public.mufroverse_player_data for insert to authenticated with check (user_id=(select auth.uid()));
    create policy own_update on public.mufroverse_player_data for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
  end if;
end
$setup$;
notify pgrst, 'reload schema';
commit;
