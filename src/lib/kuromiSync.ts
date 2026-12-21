import { isNewerCare, normalizeCare, type CareSnapshot } from "./kuromiCare";

export type KuromiSync = {
  push(snapshot: CareSnapshot): void;
  stop(): void;
};

/** Supabase keeps the sign-in under a key like `sb-<project>-auth-token`. */
export function hasStoredSession(storage: Storage = window.localStorage) {
  for (let index = 0; index < storage.length; index += 1) {
    if (/^sb-.+-auth-token$/.test(storage.key(index) ?? "")) return true;
  }
  return false;
}

type Row = { stats: unknown; cared_at: string };

const toSnapshot = (row: Row | null | undefined) => (row ? normalizeCare({ stats: row.stats, caredAt: row.cared_at }) : null);

/**
 * Connects this page's Kuromi to the one shared by the two members. Returns null, and the
 * game stays on this device only, for visitors who never signed in or whose account has no access.
 * The database code is only downloaded when there is a sign-in to use it with.
 */
export async function startKuromiSync(getLocal: () => CareSnapshot, onRemote: (snapshot: CareSnapshot) => void): Promise<KuromiSync | null> {
  if (!hasStoredSession()) return null;
  const { supabase } = await import("./supabase");
  if (!supabase) return null;
  const client = supabase;
  const { data } = await client.auth.getSession();
  if (!data.session) return null;

  let stopped = false;
  let latestSent: string | null = null;

  async function push(snapshot: CareSnapshot) {
    latestSent = snapshot.caredAt;
    const { error } = await client
      .from("game_state")
      .upsert({ id: "shared", stats: snapshot.stats, cared_at: snapshot.caredAt }, { onConflict: "id" });
    return !error;
  }

  async function pull() {
    const { data: row, error } = await client.from("game_state").select("stats, cared_at").eq("id", "shared").maybeSingle();
    if (error) throw error;
    return toSnapshot(row as Row | null);
  }

  /** Whichever Kuromi was cared for last wins, here or there. */
  async function reconcile() {
    const remote = await pull();
    if (stopped) return;
    const local = getLocal();
    if (remote && isNewerCare(remote, local)) onRemote(remote);
    else if (!remote || isNewerCare(local, remote)) await push(local);
  }

  try {
    await reconcile();
  } catch {
    return null;
  }

  const channel = client
    .channel("game_state")
    .on("postgres_changes", { event: "*", schema: "public", table: "game_state" }, (payload) => {
      const snapshot = toSnapshot(payload.new as Row);
      if (snapshot && snapshot.caredAt !== latestSent && isNewerCare(snapshot, getLocal())) onRemote(snapshot);
    })
    .subscribe();

  const refresh = () => {
    if (document.visibilityState === "visible") void reconcile().catch(() => undefined);
  };
  window.addEventListener("online", refresh);
  document.addEventListener("visibilitychange", refresh);

  return {
    push(snapshot) {
      // A failed send is retried by the next reconcile, when the page is back online or in view.
      void push(snapshot);
    },
    stop() {
      stopped = true;
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
      void client.removeChannel(channel);
    },
  };
}
