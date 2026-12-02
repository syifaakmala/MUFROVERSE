-- Apply once, as the project owner, in the owner's Supabase project.
begin;

create type public.mufro_game as enum ('memory','word','letter','sound','guardian');
create type public.mufro_tier as enum ('bronze','silver','gold');

create table public.mufro_planets (
  planet_id text primary key,
  word_count smallint not null check (word_count > 0)
);
insert into public.mufro_planets values
 ('fruits',20),('animals',20),('family-home',20),('school',20),('food',20),
 ('professions',20),('places',20),('numbers',50),('time-days',35);

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  player_name text not null check (length(trim(player_name)) between 1 and 24),
  gender text not null check (gender in ('Male','Female')),
  avatar text generated always as (case gender when 'Female' then 'female-astronaut' else 'male-astronaut' end) stored,
  player_role text not null check (player_role in ('General','Scientist','Adventurer','Captain','Inventor','Navigator','General Scientist','Adventure Captain')),
  created_at timestamptz default now() not null, updated_at timestamptz default now() not null
);
create table public.player_game_progress (
  user_id uuid references public.profiles on delete cascade,
  planet_id text references public.mufro_planets, game_id public.mufro_game,
  unlocked_round smallint not null default 1, completed_rounds smallint not null default 0,
  completion_status text not null check (completion_status in ('active','complete')), updated_at timestamptz not null default now(),
  primary key(user_id,planet_id,game_id)
);
create table public.game_scores (
  user_id uuid references public.profiles on delete cascade, planet_id text references public.mufro_planets, game_id public.mufro_game,
  final_score smallint not null check (final_score between 0 and 100), best_score smallint not null check (best_score between final_score and 100),
  completed_at timestamptz not null default now(), primary key(user_id,planet_id,game_id)
);
create table public.player_achievements (
  user_id uuid references public.profiles on delete cascade, planet_id text references public.mufro_planets, achievement_id public.mufro_game,
  badge_tier public.mufro_tier not null, best_score smallint not null check (best_score between 60 and 100),
  first_unlocked_at timestamptz not null default now(), upgraded_at timestamptz, primary key(user_id,planet_id,achievement_id)
);
create table public.player_xp (
  user_id uuid primary key references public.profiles on delete cascade, total_xp integer not null default 0 check(total_xp>=0)
);
create table public.xp_transactions (
  user_id uuid, planet_id text, achievement_id public.mufro_game,
  xp_amount integer not null check (xp_amount>0), created_at timestamptz not null default now(),
  primary key(user_id,planet_id,achievement_id),
  foreign key(user_id,planet_id,achievement_id) references public.player_achievements on delete cascade
);
create table public.planet_master_emblems (
  user_id uuid references public.profiles on delete cascade, planet_id text references public.mufro_planets,
  unlocked_at timestamptz not null default now(), primary key(user_id,planet_id)
);
create table public.achievement_history (
  user_id uuid, planet_id text, achievement_id public.mufro_game, previous_tier public.mufro_tier, new_tier public.mufro_tier not null,
  score smallint not null check (score between 60 and 100), created_at timestamptz not null default now(),
  primary key(user_id,planet_id,achievement_id,new_tier),
  foreign key(user_id,planet_id,achievement_id) references public.player_achievements on delete cascade
);

-- Only the authoritative game service can open runs and write validated telemetry.
create schema mufro_private;
revoke all on schema mufro_private from public, anon, authenticated;
create table mufro_private.runs (
  run_id uuid primary key, user_id uuid not null references public.profiles on delete cascade,
  planet_id text not null references public.mufro_planets, game_id public.mufro_game not null,
  total_rounds smallint not null check(total_rounds>0), opened_at timestamptz not null default now()
);
create table mufro_private.rounds (
  run_id uuid references mufro_private.runs on delete cascade, round_no smallint check(round_no>0),
  -- Keep full precision until computing the final integer score.
  round_score numeric not null check(round_score between 0 and 100),
  result jsonb not null default '{}'::jsonb, primary key(run_id,round_no)
);
alter table mufro_private.runs enable row level security;
alter table mufro_private.rounds enable row level security;
revoke all on all tables in schema mufro_private from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['profiles','player_game_progress','game_scores','player_achievements','player_xp','xp_transactions','planet_master_emblems','achievement_history'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy own_read on public.%I for select to authenticated using ((select auth.uid()) = user_id)',t);
  end loop;
end $$;
alter table public.mufro_planets enable row level security;
revoke all on public.mufro_planets from public,anon,authenticated;
grant select on public.mufro_planets to authenticated;
create policy catalog_read on public.mufro_planets for select to authenticated using (true);

create function public.save_explorer_profile(p_name text,p_gender text,p_role text)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid();
begin
 if u is null then raise exception 'Sign in first'; end if;
 insert into public.profiles(user_id,player_name,gender,player_role) values(u,trim(p_name),p_gender,p_role)
 on conflict(user_id) do update set player_name=excluded.player_name,gender=excluded.gender,
 player_role=excluded.player_role,updated_at=now();
end $$;
revoke execute on function public.save_explorer_profile(text,text,text) from public,anon,authenticated;
grant execute on function public.save_explorer_profile(text,text,text) to authenticated;

create function public.open_verified_run(p_run uuid,p_user uuid,p_planet text,p_game public.mufro_game)
returns integer language plpgsql security definer set search_path='' as $$
declare n integer; per_round integer; total integer; prior mufro_private.runs%rowtype;
begin
 select word_count into strict n from public.mufro_planets where planet_id=p_planet;
 if p_game='guardian' and (select count(*) from public.player_game_progress
    where user_id=p_user and planet_id=p_planet and game_id<>'guardian' and completion_status='complete')<>4 then
   raise exception 'Prerequisite games incomplete';
 end if;
 per_round := case when p_game='guardian' then n when p_game='sound' or (p_game='letter' and n=20) then 4 else 5 end;
 total := (n+per_round-1)/per_round;
 insert into mufro_private.runs(run_id,user_id,planet_id,game_id,total_rounds) values(p_run,p_user,p_planet,p_game,total)
 on conflict(run_id) do nothing;
 select * into strict prior from mufro_private.runs where run_id=p_run;
 if (prior.user_id,prior.planet_id,prior.game_id) is distinct from (p_user,p_planet,p_game) then raise exception 'Run identity conflict'; end if;
 return total;
end $$;
revoke execute on function public.open_verified_run(uuid,uuid,text,public.mufro_game) from public,anon,authenticated;
grant execute on function public.open_verified_run(uuid,uuid,text,public.mufro_game) to service_role;

-- These counters must come from a server-side adjudicator, not from a browser.
-- Arrays contain one entry per level/session, after all required items are solved.
create function public.commit_verified_round(p_run uuid,p_round integer,p_correct integer[],p_attempts integer[],
    p_quiz_correct integer default null,p_catch_misses integer default null,p_catch_complete boolean default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r mufro_private.runs%rowtype; n integer; per_round integer; items integer; levels integer; i integer;
 score numeric := 0; final integer; best integer; tier public.mufro_tier; old public.mufro_tier;
 prior jsonb; xp integer := 0; emblem boolean := false; status text := 'round';
begin
 select * into strict r from mufro_private.runs where run_id=p_run for update;
 select result into prior from mufro_private.rounds where run_id=p_run and round_no=p_round;
 if found then return prior || jsonb_build_object('replayed',true); end if;
 if p_round is null or p_round not between 1 and r.total_rounds or
   (select count(*) from mufro_private.rounds where run_id=p_run)<>p_round-1 then raise exception 'Round sequence mismatch'; end if;
 select word_count into strict n from public.mufro_planets where planet_id=r.planet_id;
 if r.game_id='guardian' then
   if p_quiz_correct is null or p_quiz_correct not between 0 and 10 or p_catch_complete is not true or
      p_catch_misses is null or p_catch_misses not between 0 and 2 then raise exception 'Guardian incomplete'; end if;
   score := 7*p_quiz_correct + .30*(100-20*p_catch_misses);
 else
   levels := case r.game_id when 'memory' then 1 when 'sound' then 3 else 2 end;
   per_round := case when r.game_id='sound' or (r.game_id='letter' and n=20) then 4 else 5 end;
   items := least(per_round,n-((p_round-1)*per_round));
   if coalesce(array_ndims(p_correct),0)<>1 or coalesce(array_ndims(p_attempts),0)<>1
     or array_lower(p_correct,1)<>1 or array_lower(p_attempts,1)<>1
     or cardinality(p_correct)<>levels or cardinality(p_attempts)<>levels then raise exception 'Invalid session count'; end if;
   for i in 1..levels loop
    if p_correct[i] is null or p_attempts[i] is null or p_correct[i]<>items or p_attempts[i]<items then raise exception 'Incomplete session'; end if;
    score:=score+(100::numeric*items/p_attempts[i])/levels;
   end loop;
 end if;
 -- A per-player lock also serializes two different games finishing on the same planet.
 insert into public.player_xp(user_id) values(r.user_id) on conflict do nothing;
 perform 1 from public.player_xp where user_id=r.user_id for update;
 insert into mufro_private.rounds(run_id,round_no,round_score) values(p_run,p_round,score);
 insert into public.player_game_progress as pg(user_id,planet_id,game_id,completed_rounds,unlocked_round,completion_status)
 values(r.user_id,r.planet_id,r.game_id,p_round,least(p_round+1,r.total_rounds),case when p_round=r.total_rounds then 'complete' else 'active' end)
 on conflict(user_id,planet_id,game_id) do update set completed_rounds=greatest(pg.completed_rounds,excluded.completed_rounds),
 unlocked_round=greatest(pg.unlocked_round,excluded.unlocked_round), completion_status=case when pg.completion_status='complete' then 'complete' else excluded.completion_status end, updated_at=now();
 if p_round=r.total_rounds then
  select round(avg(round_score))::integer into final from mufro_private.rounds where run_id=p_run;
  insert into public.game_scores as gs(user_id,planet_id,game_id,final_score,best_score) values(r.user_id,r.planet_id,r.game_id,final,final)
  on conflict(user_id,planet_id,game_id) do update set final_score=excluded.final_score,best_score=greatest(gs.best_score,excluded.best_score),completed_at=now()
  returning best_score into best;
  status:='complete';
  if best>=60 then
    tier:=case when best>=90 then 'gold' when best>=75 then 'silver' else 'bronze' end;
    select badge_tier into old from public.player_achievements where user_id=r.user_id and planet_id=r.planet_id and achievement_id=r.game_id;
    insert into public.player_achievements as a(user_id,planet_id,achievement_id,badge_tier,best_score)
      values(r.user_id,r.planet_id,r.game_id,tier,best) on conflict(user_id,planet_id,achievement_id) do update
      set best_score=greatest(a.best_score,excluded.best_score),badge_tier=greatest(a.badge_tier,excluded.badge_tier),
      upgraded_at=case when excluded.badge_tier>a.badge_tier then now() else a.upgraded_at end;
    if old is null or old<tier then
     insert into public.achievement_history values(r.user_id,r.planet_id,r.game_id,old,tier,best,now());
     if old is null then
       status:='unlocked';
       insert into public.xp_transactions values(r.user_id,r.planet_id,r.game_id,100,now()) on conflict do nothing;
       if found then xp:=100; update public.player_xp set total_xp=total_xp+xp where user_id=r.user_id; end if;
     else status:='upgraded'; end if;
    end if;
    if (select count(*) from public.player_achievements where user_id=r.user_id and planet_id=r.planet_id)=5 then
     insert into public.planet_master_emblems values(r.user_id,r.planet_id,now()) on conflict do nothing;
     emblem:=found;
    end if;
  end if;
 end if;
 prior:=jsonb_build_object('status',status,'round',p_round,'finalScore',final,'bestScore',best,'tier',tier,'xpAwarded',xp,'newEmblem',emblem,'replayed',false);
 update mufro_private.rounds set result=prior where run_id=p_run and round_no=p_round;
 return prior;
end $$;
revoke execute on function public.commit_verified_round(uuid,integer,integer[],integer[],integer,integer,boolean) from public,anon,authenticated;
grant execute on function public.commit_verified_round(uuid,integer,integer[],integer[],integer,integer,boolean) to service_role;
commit;
