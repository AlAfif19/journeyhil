-- One Kuromi shared by the two member accounts. Safe to run again.

create table if not exists public.game_state (
  id text primary key default 'shared' check (id = 'shared'),
  stats jsonb not null,
  -- When the stats were last set; how far they have dropped since is worked out from this.
  cared_at timestamptz not null,
  updated_by text
);

alter table public.game_state enable row level security;

drop policy if exists "members read kuromi" on public.game_state;
create policy "members read kuromi" on public.game_state
  for select to authenticated using (public.is_member());

drop policy if exists "members add kuromi" on public.game_state;
create policy "members add kuromi" on public.game_state
  for insert to authenticated with check (public.is_member());

drop policy if exists "members care for kuromi" on public.game_state;
create policy "members care for kuromi" on public.game_state
  for update to authenticated using (public.is_member()) with check (public.is_member());

-- An older care action arriving late never replaces a newer one.
create or replace function public.game_state_keep_newest()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.cared_at < old.cared_at then
    return old;
  end if;
  new.updated_by := lower(coalesce(auth.jwt() ->> 'email', new.updated_by));
  return new;
end;
$$;

drop trigger if exists game_state_keep_newest on public.game_state;
create trigger game_state_keep_newest
  before insert or update on public.game_state
  for each row execute function public.game_state_keep_newest();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'game_state'
  ) then
    alter publication supabase_realtime add table public.game_state;
  end if;
end;
$$;
