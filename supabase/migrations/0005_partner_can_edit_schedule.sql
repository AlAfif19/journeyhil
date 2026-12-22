-- A member may also change the partner's class schedule (Jadwal); every other part of the
-- partner's planner stays read-only. updated_by records who made each change.
create or replace function public.can_write_item(target text, item_kind text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_member()
    and (target = 'bareng' or target = lower(coalesce(auth.jwt() ->> 'email', '')) or item_kind = 'schedule');
$$;

revoke all on function public.can_write_item(text, text) from public;
grant execute on function public.can_write_item(text, text) to authenticated;

drop policy if exists "members add planner items" on public.planner_items;
create policy "members add planner items" on public.planner_items
  for insert to authenticated with check (public.can_write_item(space, kind));

drop policy if exists "members change planner items" on public.planner_items;
create policy "members change planner items" on public.planner_items
  for update to authenticated using (public.can_write_item(space, kind)) with check (public.can_write_item(space, kind));
