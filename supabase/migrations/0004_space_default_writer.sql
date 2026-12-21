-- An entry sent without a planner (from a page still running an older version of the site) goes to
-- the writer's own planner instead of the shared one.
alter table public.planner_items
  alter column space set default lower(coalesce(auth.jwt() ->> 'email', 'bareng'));
