-- Who can see and change what. Runs in a transaction that is rolled back.
-- Needs the Supabase roles and auth.uid(); any failure stops the script with an error.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.com');

create function pg_temp.act(who text) returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', case when who is null then '{}' else json_build_object('sub', '00000000-0000-0000-0000-00000000000' || who)::text end, true);
  execute case when who is null then 'set local role anon' else 'set local role authenticated' end;
end $$;
create function pg_temp.want(what text, ok boolean) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;
create function pg_temp.refused(what text, query text) returns void language plpgsql as $$
begin
  begin execute query; exception when insufficient_privilege or check_violation then raise notice 'ok: %', what; return; end;
  raise exception 'FAILED, was allowed: %', what;
end $$;
create function pg_temp.touched(query text) returns integer language plpgsql as $$
declare n integer; begin execute query; get diagnostics n = row_count; return n; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- A saves a trip.
select pg_temp.act('a');
insert into public.profiles (name, budget, pace, visited) values ('Olia', 'saver', 'calm', '["Rome"]');
insert into public.trips (id, destination, draft) values ('trip-aaaa', 'Barcelona', '{"days":[]}');
insert into public.trip_members (trip_id, id, name) values ('trip-aaaa', 'friend-1', 'Max');
insert into public.bookings (trip_id, id, kind, title, code, source) values ('trip-aaaa', 'b1', 'hotel', 'H', 'SECRET', 'email');
select pg_temp.want('owner is a member with their name', exists (select 1 from public.trip_members where name = 'Olia' and user_id = auth.uid()));
select pg_temp.want('owner has an invitation code', (select count(*) = 1 from public.trip_invites));
select set_config('test.code', code, true) from public.trip_invites;
select pg_temp.refused('saving a trip as someone else', $q$insert into public.trips (id, owner_id, destination, draft) values ('trip-bbbb', '00000000-0000-0000-0000-00000000000b', 'X', '{}')$q$);
select pg_temp.refused('adding a stranger as a member', $q$insert into public.trip_members (trip_id, user_id, name) values ('trip-aaaa', '00000000-0000-0000-0000-00000000000c', 'C')$q$);
select pg_temp.refused('visited places in the shared style', $q$update public.trip_members set style = '{"visited":[]}' where user_id = auth.uid()$q$);

-- A stranger with an account.
select pg_temp.act('b');
select pg_temp.want('stranger sees nothing', not exists (select 1 from public.trips) and not exists (select 1 from public.trip_members)
  and not exists (select 1 from public.trip_invites) and not exists (select 1 from public.bookings) and not exists (select 1 from public.profiles));
select pg_temp.want('stranger changes nothing', pg_temp.touched($q$update public.trips set destination = 'X'$q$) = 0 and pg_temp.touched('delete from public.trips') = 0);
select pg_temp.refused('stranger adds a booking', $q$insert into public.bookings (trip_id, id, kind, source) values ('trip-aaaa', 'x', 'hotel', 'email')$q$);
select pg_temp.refused('stranger adds a friend', $q$insert into public.trip_members (trip_id, id, name) values ('trip-aaaa', 'x', 'X')$q$);

-- A visitor without an account.
select pg_temp.act(null);
select pg_temp.want('the link opens the summary', public.get_invite(current_setting('test.code')) ->> 'destination' = 'Barcelona');
select pg_temp.want('the summary has no private data', public.get_invite(current_setting('test.code'))::text !~ 'SECRET|example.com|Rome|Max|0000000a');
select pg_temp.want('a wrong code opens nothing', public.get_invite('nope') is null);
select pg_temp.refused('visitor reads trips', 'select * from public.trips');
select pg_temp.refused('visitor reads profiles', 'select * from public.profiles');
select pg_temp.refused('visitor joins', $q$select public.join_trip('x', 'x')$q$);

-- B joins under the name that was on the list.
select pg_temp.act('b');
select pg_temp.want('joining returns the trip', public.join_trip(current_setting('test.code'), 'max') = 'trip-aaaa');
select pg_temp.want('joining twice is harmless', public.join_trip(current_setting('test.code'), 'max') = 'trip-aaaa');
select pg_temp.want('the friend from the list became a member', (select count(*) = 2 from public.trip_members));
select pg_temp.want('member edits the plan', pg_temp.touched($q$update public.trips set wishes = 'sea'$q$) = 1);
select pg_temp.want('member does not see the bookings of others', not exists (select 1 from public.bookings));
select pg_temp.want('member does not see the profile of others', not exists (select 1 from public.profiles));
select pg_temp.want('member does not see the invitation code', not exists (select 1 from public.trip_invites));
select pg_temp.want('member cannot delete the trip', pg_temp.touched('delete from public.trips') = 0);
select pg_temp.want('member cannot remove the owner', pg_temp.touched('delete from public.trip_members') = 0);
select pg_temp.want('member edits only their own row', pg_temp.touched($q$update public.trip_members set name = 'Maks'$q$) = 1);
select pg_temp.refused('member takes over the trip', $q$update public.trips set owner_id = auth.uid()$q$);

-- A again.
select pg_temp.act('a');
select pg_temp.want('owner sees the edit', (select wishes = 'sea' from public.trips));
select pg_temp.want('owner removes the other person, never themselves', pg_temp.touched('delete from public.trip_members') = 1);
select pg_temp.act('b');
select pg_temp.want('a removed person loses access', not exists (select 1 from public.trips));
select pg_temp.act('a');
select pg_temp.want('owner deletes the trip', pg_temp.touched('delete from public.trips') = 1);
reset role;
select pg_temp.want('everything in the trip goes with it', not exists (select 1 from public.bookings) and not exists (select 1 from public.trip_members));
rollback;
