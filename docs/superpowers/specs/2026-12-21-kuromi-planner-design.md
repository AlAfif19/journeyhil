# Kuromi Planner Design

## Goal

Add a set of Kuromi-style planners that Hilfia can fill in on her phone, and that both of us can see on any device. Hosting stays on Vercel exactly as it is: no new host, no server of our own.

## Hosting and Data

- **Vercel keeps hosting the site.** Nothing about the build, the domain or `vercel.json` changes.
- **Supabase is only the database and login.** The page talks to Supabase straight from the browser with `@supabase/supabase-js`. No API routes, no extra server.
- Keys live in Vercel environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (the public "anon/publishable" key). The secret service-role key is never used in the site.
- Every table has Row Level Security, so the public key can only read and write rows that belong to the signed-in person, or to the shared space of the two allowed accounts.
- The Supabase integration in the Vercel Marketplace can create the project and set both variables automatically.

### Free tier limits to remember

- 500 MB database and 50,000 monthly users, far more than two people need.
- A free project is **paused after 7 days without any activity**. Data is kept, but the project has to be resumed from the Supabase dashboard. Normal daily use keeps it awake.

### Without Supabase

Vercel no longer has its own database; Vercel KV and Vercel Postgres moved to Marketplace partners (Upstash, Neon). Those also work without changing the host, but Supabase is the one that also includes login and row security, so less code is needed.

## Login

- Magic link by email (no password). Only two allowed emails can sign in; the list lives in a database table checked by the security policies.
- Signed out, every planner still works and saves on the device only, so the site is usable before Supabase is set up and while offline.
- On first sign-in, data saved on the device is uploaded once.

## Data Layer

One small store, `src/lib/plannerStore.ts`, used by every planner:

- `load(kind)`, `save(kind, data)`, `subscribe(kind, callback)`.
- Writes go to `localStorage` first (instant, works offline), then to Supabase when signed in.
- Realtime subscription updates the other device when one of us changes something.
- Conflicts: last write wins per item, using `updated_at`.

### Tables

- `allowed_members (email)`: the two accounts.
- `planner_items (id, space, kind, data jsonb, updated_at, updated_by)`: one row per planner entry. `kind` is `schedule`, `todo`, `habit`, `wish`, `calendar`, `journal`, `daily`, `shopping`, `note`.
- `game_state (space, stats jsonb, updated_at)`: Kuromi Care stats.

A single `jsonb` table keeps new planner types from needing a migration each time.

## Page

- New route `/planner`, linked from the card menu next to Album and Main. The main page stays as light as it is now; the planner code is loaded only on that route.
- Same side menu style as the Hilfia card, shrinking on phones the same way.
- Colours from the reference palette: `#2B1E3D`, `#3C2857`, `#4F2956`, `#A38FBE`, `#CEB7E1`, `#E5CBD8`.
- Layouts are redrawn in CSS with the Kuromi assets already in the project; the reference images are not copied in.
- Each planner has Print and Save as image.

## Phases

1. **Setup:** Supabase project, tables, policies, login, `plannerStore`, `/planner` shell.
2. **Daily use:** Weekly class schedule (today's column highlighted, lab-assistant slots), To-do list, Habit tracker.
3. **Wishlist "tahan dulu":** item, why, waiting period of 1 to 30 days, price comparison, final decision; I can read it for gift ideas.
4. **Calendar:** colour-coded weekly view for class, HMTL, DPM, theatre and plans together.
5. **Journal:** books, films and dates with heart ratings and favourite quotes.
6. **Printables:** daily plan, shopping list, notes, labels; print and image export for all planners.
7. **Game on Supabase:** Kuromi Care stats saved to `game_state` so they follow the account; share links keep working as they do now.

## Testing

- Unit tests for `plannerStore` against an in-memory fake: offline save, upload on sign-in, last-write-wins merge.
- Each planner: add, edit, delete and reload in the browser at 320, 390 and 1366 px.
- Security policies checked with a third, not-allowed account: it must read and write nothing.
