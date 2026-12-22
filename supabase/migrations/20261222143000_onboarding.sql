-- Goira: people, trips, members, invitations and bookings.
-- Every table has row level security, and every privilege is granted by hand below.

create schema if not exists private;
revoke all on schema private from public;

-- Tables ---------------------------------------------------------------------

-- Private: only the person sees their own row. `visited` never leaves it.
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null default '' check (length(name) <= 60),
  budget text check (budget in ('saver', 'balanced', 'comfort')),
  pace text check (pace in ('calm', 'mixed', 'active')),
  interests text[] not null default '{}' check (
    interests <@ array['food', 'art', 'history', 'nature', 'sea', 'active', 'nightlife', 'shopping']
  ),
  visited jsonb not null default '[]' check (jsonb_typeof(visited) = 'array' and length(visited::text) <= 50000)
);

create table public.trips (
  -- Made by the app, because a draft exists before it is saved.
  id text primary key check (id ~ '^[A-Za-z0-9_-]{8,60}$'),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  destination text not null check (length(destination) between 1 and 200),
  start_date date,
  end_date date,
  budget numeric check (budget >= 0),
  currency text not null default 'UAH' check (currency in ('UAH', 'EUR', 'USD')),
  budget_scope text not null default 'group' check (budget_scope in ('group', 'person')),
  people integer check (people > 0),
  wishes text not null default '' check (length(wishes) <= 2000),
  draft jsonb not null check (jsonb_typeof(draft) = 'object' and length(draft::text) <= 200000),
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index on public.trips (owner_id);

-- People in a trip. Without user_id it is a friend whom the owner has only put on the list.
create table public.trip_members (
  trip_id text not null references public.trips (id) on delete cascade,
  id text not null default gen_random_uuid()::text check (length(id) between 1 and 60),
  user_id uuid references auth.users (id) on delete cascade,
  name text not null default '' check (length(name) <= 60),
  style jsonb check (
    jsonb_typeof(style) = 'object' and not style ? 'visited' and length(style::text) <= 1000
  ),
  created_at timestamptz not null default now(),
  primary key (trip_id, id),
  unique (trip_id, user_id)
);
create index on public.trip_members (user_id);

-- Kept apart from trips, so that only the owner can read the code.
create table public.trip_invites (
  trip_id text primary key references public.trips (id) on delete cascade,
  code text not null unique default replace(gen_random_uuid()::text, '-', '')
);

-- Private: each person sees only the bookings they added.
create table public.bookings (
  trip_id text not null references public.trips (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 60),
  kind text not null check (kind in ('flight', 'hotel')),
  title text not null default '' check (length(title) <= 200),
  code text not null default '' check (length(code) <= 60),
  start_date date,
  end_date date,
  source text not null check (source in ('email', 'example')),
  paid boolean not null default false,
  needs_review boolean not null default false,
  primary key (trip_id, user_id, id)
);
create index on public.bookings (user_id);

-- Helpers --------------------------------------------------------------------
-- security definer, so that a policy on trip_members can ask about trip_members.

create function private.is_member(trip text) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.trip_members m where m.trip_id = trip and m.user_id = (select auth.uid())) $$;

create function private.is_owner(trip text) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.trips t where t.id = trip and t.owner_id = (select auth.uid())) $$;

-- A saved trip gets its owner as the first member, and an invitation code.
create function private.after_trip_insert() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.trip_members (trip_id, user_id, name)
  values (new.id, new.owner_id, coalesce((select p.name from public.profiles p where p.id = new.owner_id), ''));
  insert into public.trip_invites (trip_id) values (new.id);
  return new;
end $$;

create trigger after_trip_insert after insert on public.trips
for each row execute function private.after_trip_insert();

-- Called by the app ----------------------------------------------------------

-- What anyone with the link sees: no addresses, no bookings, no list of friends.
create function public.get_invite(invite text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', t.id, 'destination', t.destination, 'start_date', t.start_date, 'end_date', t.end_date,
    'budget', t.budget, 'currency', t.currency, 'budget_scope', t.budget_scope, 'people', t.people,
    'wishes', t.wishes, 'draft', t.draft, 'owner_name', m.name, 'owner_style', m.style)
  from public.trip_invites i
  join public.trips t on t.id = i.trip_id
  left join public.trip_members m on m.trip_id = t.id and m.user_id = t.owner_id
  where i.code = invite
$$;

create function public.join_trip(invite text, member_name text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  trip text;
  clean_name text := left(trim(coalesce(member_name, '')), 60);
begin
  if me is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select i.trip_id into trip from public.trip_invites i where i.code = invite;
  if trip is null then raise exception 'invitation not found' using errcode = 'P0002'; end if;
  if exists (select 1 from public.trip_members m where m.trip_id = trip and m.user_id = me) then return trip; end if;
  -- The friend was on the list under this name: they are no longer just invited.
  delete from public.trip_members m where m.trip_id = trip and m.user_id is null and lower(m.name) = lower(clean_name);
  insert into public.trip_members (trip_id, user_id, name) values (trip, me, clean_name)
  on conflict (trip_id, user_id) do nothing;
  return trip;
end $$;

-- Access ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.trip_invites enable row level security;
alter table public.bookings enable row level security;

revoke all on public.profiles, public.trips, public.trip_members, public.trip_invites, public.bookings from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.get_invite(text), public.join_trip(text, text) from public, anon, authenticated;

grant usage on schema private to authenticated;
grant execute on function private.is_member(text), private.is_owner(text) to authenticated;
grant execute on function public.get_invite(text) to anon, authenticated;
grant execute on function public.join_trip(text, text) to authenticated;

grant select, insert, update on public.profiles to authenticated;
create policy "own profile" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- owner_id is not in the lists: it is always the person who saves the trip, and it never changes.
grant select, delete on public.trips to authenticated;
grant insert (id, destination, start_date, end_date, budget, currency, budget_scope, people, wishes, draft) on public.trips to authenticated;
grant update (destination, start_date, end_date, budget, currency, budget_scope, people, wishes, draft) on public.trips to authenticated;
create policy "members read" on public.trips for select to authenticated using (private.is_member(id));
create policy "anyone signed in creates" on public.trips for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "members edit" on public.trips for update to authenticated using (private.is_member(id)) with check (private.is_member(id));
create policy "owner deletes" on public.trips for delete to authenticated using (owner_id = (select auth.uid()));

-- user_id is not in the lists: joining goes only through join_trip.
grant select, delete on public.trip_members to authenticated;
grant insert (trip_id, id, name) on public.trip_members to authenticated;
grant update (name, style) on public.trip_members to authenticated;
create policy "members read" on public.trip_members for select to authenticated using (private.is_member(trip_id));
create policy "owner adds friends" on public.trip_members for insert to authenticated with check (private.is_owner(trip_id) and user_id is null);
create policy "own row" on public.trip_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner removes others" on public.trip_members for delete to authenticated
  using (private.is_owner(trip_id) and user_id is distinct from (select auth.uid()));

grant select on public.trip_invites to authenticated;
create policy "owner reads" on public.trip_invites for select to authenticated using (private.is_owner(trip_id));

grant select, insert, update, delete on public.bookings to authenticated;
create policy "own bookings" on public.bookings for all to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id))
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));
