-- Kuromi Planner: one shared space for the two allowed accounts.
-- Run once against the project database; every statement is safe to run again.

create table if not exists public.allowed_members (
  email text primary key check (email = lower(email))
);

insert into public.allowed_members (email) values
  ('alafifabdurrahman8@gmail.com'),
  ('hilfiaqisthii@gmail.com')
on conflict do nothing;

alter table public.allowed_members enable row level security;

-- Security definer so the policies below can read the list without exposing it.
create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.allowed_members m
    where m.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_member() from public;
grant execute on function public.is_member() to authenticated;

drop policy if exists "members read the member list" on public.allowed_members;
create policy "members read the member list" on public.allowed_members
  for select to authenticated using (public.is_member());

-- Every planner entry. Deleting only marks a row, so the deletion reaches the other device.
create table if not exists public.planner_items (
  id uuid primary key,
  kind text not null check (kind in ('schedule', 'todo', 'habit', 'wish', 'calendar', 'journal', 'daily', 'shopping', 'note')),
  data jsonb not null default '{}'::jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by text
);

create index if not exists planner_items_updated_at on public.planner_items (updated_at);

alter table public.planner_items enable row level security;

drop policy if exists "members read planner items" on public.planner_items;
create policy "members read planner items" on public.planner_items
  for select to authenticated using (public.is_member());

drop policy if exists "members add planner items" on public.planner_items;
create policy "members add planner items" on public.planner_items
  for insert to authenticated with check (public.is_member());

drop policy if exists "members change planner items" on public.planner_items;
create policy "members change planner items" on public.planner_items
  for update to authenticated using (public.is_member()) with check (public.is_member());

-- Last write wins: an older edit arriving late never replaces a newer one.
create or replace function public.planner_items_keep_newest()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return old;
  end if;
  new.updated_by := lower(coalesce(auth.jwt() ->> 'email', new.updated_by));
  return new;
end;
$$;

drop trigger if exists planner_items_keep_newest on public.planner_items;
create trigger planner_items_keep_newest
  before insert or update on public.planner_items
  for each row execute function public.planner_items_keep_newest();

-- Live updates between the two devices.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'planner_items'
  ) then
    alter publication supabase_realtime add table public.planner_items;
  end if;
end;
$$;
