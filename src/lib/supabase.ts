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

type Row = { id: string; kind: PlannerKind; data: unknown; deleted: boolean; updated_at: string };

const toRecord = (row: Row): PlannerRecord => ({
  id: row.id,
  kind: row.kind,
  data: row.data,
  deleted: row.deleted,
  updatedAt: new Date(row.updated_at).toISOString(),
});

export function supabaseRemote(client: SupabaseClient): RemoteStore {
  return {
    async pull() {
      const { data, error } = await client.from("planner_items").select("id, kind, data, deleted, updated_at");
      if (error) throw error;
      return (data as Row[]).map(toRecord);
    },
    async push(records) {
      const rows = records.map((r) => ({ id: r.id, kind: r.kind, data: r.data, deleted: r.deleted, updated_at: r.updatedAt }));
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
