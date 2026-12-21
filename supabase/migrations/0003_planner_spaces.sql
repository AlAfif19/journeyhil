-- Each member gets their own planner, readable by the other, plus one shared "bareng" planner.
-- Safe to run again.

alter table public.allowed_members add column if not exists display_name text;
update public.allowed_members set display_name = 'Alafif' where email = 'alafifabdurrahman8@gmail.com' and display_name is null;
update public.allowed_members set display_name = 'Hilfia' where email = 'hilfiaqisthii@gmail.com' and display_name is null;

-- 'bareng' for the shared planner, otherwise the owner's email.
alter table public.planner_items add column if not exists space text;
alter table public.planner_items add column if not exists created_by text;
update public.planner_items set created_by = coalesce(created_by, updated_by) where created_by is null;
update public.planner_items set space = coalesce(space, created_by, 'bareng') where space is null;
alter table public.planner_items alter column space set not null;
alter table public.planner_items alter column space set default 'bareng';
create index if not exists planner_items_space on public.planner_items (space);

-- A member may write in the shared planner and in their own; the partner's planner is read-only.
create or replace function public.can_write_space(target text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_member()
    and (target = 'bareng' or target = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

revoke all on function public.can_write_space(text) from public;
grant execute on function public.can_write_space(text) to authenticated;

drop policy if exists "members add planner items" on public.planner_items;
create policy "members add planner items" on public.planner_items
  for insert to authenticated with check (public.can_write_space(space));

drop policy if exists "members change planner items" on public.planner_items;
create policy "members change planner items" on public.planner_items
  for update to authenticated using (public.can_write_space(space)) with check (public.can_write_space(space));

-- Who first wrote an entry never changes; the last editor is kept in updated_by.
create or replace function public.planner_items_keep_newest()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  writer text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then
      return old;
    end if;
    new.created_by := old.created_by;
    new.space := old.space;
  else
    new.created_by := coalesce(nullif(writer, ''), new.created_by);
  end if;
  new.updated_by := coalesce(nullif(writer, ''), new.updated_by);
  return new;
end;
$$;
