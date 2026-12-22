import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { PlannerKind, PlannerRecord, RemoteStore } from "./plannerStore";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

/** Null when the keys are missing, for example in tests; the planner then works on the device only. */
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        // The sign-in link may be opened in a different browser than the one that asked for it,
        // for example Gmail's own viewer on a phone, so the session travels in the link itself.
        auth: { flowType: "implicit", persistSession: true, detectSessionInUrl: true },
      })
    : null;

type Row = { id: string; kind: PlannerKind; data: unknown; deleted: boolean; updated_at: string; space: string; created_by: string | null; updated_by?: string | null };

const toRecord = (row: Row): PlannerRecord => ({
  id: row.id,
  kind: row.kind,
  data: row.data,
  deleted: row.deleted,
  updatedAt: new Date(row.updated_at).toISOString(),
  space: row.space,
  createdBy: row.created_by ?? undefined,
  updatedBy: row.updated_by ?? undefined,
});

/** The two members and their names; only a signed-in member can read this list. */
export async function fetchMembers(client: SupabaseClient) {
  const { data, error } = await client.from("allowed_members").select("email, display_name");
  if (error || !data) return [];
  return (data as { email: string; display_name: string | null }[]).map((m) => ({ email: m.email, name: m.display_name ?? m.email.split("@")[0] }));
}

export function supabaseRemote(client: SupabaseClient): RemoteStore {
  return {
    async pull() {
      const { data, error } = await client.from("planner_items").select("id, kind, data, deleted, updated_at, space, created_by, updated_by");
      if (error) throw error;
      return (data as Row[]).map(toRecord);
    },
    async push(records) {
      const rows = records.map((r) => ({
        id: r.id,
        kind: r.kind,
        data: r.data,
        deleted: r.deleted,
        updated_at: r.updatedAt,
        space: r.space ?? "bareng",
        created_by: r.createdBy ?? null,
      }));
      const { error } = await client.from("planner_items").upsert(rows, { onConflict: "id" });
      if (error) throw error;
    },
    subscribe(onChange) {
      const channel = client
        .channel("planner_items")
        .on("postgres_changes", { event: "*", schema: "public", table: "planner_items" }, (payload) => {
          if (payload.new && "id" in payload.new) onChange(toRecord(payload.new as Row));
        })
        .subscribe();
      return () => void client.removeChannel(channel);
    },
  };
}
