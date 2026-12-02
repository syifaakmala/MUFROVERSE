-- Run after the migration in a separate staging project as database owner.
-- Inserts a temporary fixture in auth.users and rolls back all changes.
begin;
do $test$
declare
 u uuid := gen_random_uuid(); run_id uuid; reply jsonb; game public.mufro_game; total integer; step integer; levels integer; items integer;
 first_run uuid; ngames integer; a integer[];
begin
 if has_function_privilege('authenticated','public.commit_verified_round(uuid,integer,integer[],integer[],integer,integer,boolean)','EXECUTE') then raise exception 'Browser role can submit scores'; end if;
 if has_function_privilege('anon','public.save_explorer_profile(text,text,text)','EXECUTE') then raise exception 'Guest can write profiles'; end if;
 if has_table_privilege('authenticated','public.player_xp','UPDATE') then raise exception 'Browser role can write XP'; end if;
 insert into auth.users(id) values(u);
 insert into public.profiles(user_id,player_name,gender,player_role) values(u,'Uji ledger','Female','Navigator');
 foreach game in array array['memory','word','letter','sound','guardian']::public.mufro_game[] loop
   run_id:=gen_random_uuid(); total:=public.open_verified_run(run_id,u,'fruits',game);
   levels:=case game when 'memory' then 1 when 'sound' then 3 else 2 end;
   items:=case game when 'sound' then 4 when 'letter' then 4 else 5 end;
   a:=array_fill(items,array[levels]);
   if game='memory' then first_run:=run_id; end if;
   for step in 1..total loop
     if game='guardian' then
       reply:=public.commit_verified_round(run_id,step,null,null,10,0,true);
     else
       reply:=public.commit_verified_round(run_id,step,a,a);
     end if;
   end loop;
   if (reply->>'finalScore')::int<>100 or reply->>'tier'<>'gold' or reply->>'status'<>'unlocked' then raise exception 'Award unexpected: %',reply; end if;
 end loop;
 if (select total_xp from public.player_xp where user_id=u)<>500 then raise exception 'Expected 500 XP'; end if;
 if (select count(*) from public.planet_master_emblems where user_id=u)<>1 then raise exception 'Master missing'; end if;
 reply:=public.commit_verified_round(first_run,4,array[5],array[5]);
 if reply->>'replayed'<>'true' then raise exception 'Retry ignored idempotency'; end if;
 if (select count(*) from public.xp_transactions where user_id=u)<>5 then raise exception 'Duplicate XP'; end if;
 run_id:=gen_random_uuid(); total:=public.open_verified_run(run_id,u,'fruits','memory');
 for step in 1..total loop reply:=public.commit_verified_round(run_id,step,array[5],array[10]); end loop;
 if (reply->>'finalScore')::int<>50 or reply->>'tier'<>'gold' or (reply->>'xpAwarded')::int<>0 then raise exception 'Replay regression'; end if;
 select count(*) into ngames from public.achievement_history where user_id=u;
 if ngames<>5 then raise exception 'Duplicate award history'; end if;
end $test$;
rollback;
