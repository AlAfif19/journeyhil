import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { jakartaNow } from "../../lib/jakartaTime";
import { browserStorage, PlannerStore, type PlannerKind } from "../../lib/plannerStore";
import { supabase, supabaseRemote } from "../../lib/supabase";

export const plannerStore = new PlannerStore(browserStorage());

export function usePlannerRecords<T>(kind: PlannerKind) {
  const records = useSyncExternalStore(plannerStore.subscribe, plannerStore.getRecords);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => plannerStore.list<T>(kind), [records, kind]);
}

export function useSyncState() {
  const status = useSyncExternalStore(plannerStore.subscribe, () => plannerStore.status);
  const pending = useSyncExternalStore(plannerStore.subscribe, () => plannerStore.pendingCount);
  return { status, pending };
}

/** Bandung time, refreshed every half minute so "hari ini" and "sekarang" stay right. */
export function useJakartaNow() {
  const [now, setNow] = useState(() => jakartaNow());
  useEffect(() => {
    const id = window.setInterval(() => setNow(jakartaNow()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** Follows the signed-in account and keeps the planner connected to the database while there is one. */
export function useSession() {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let connectedAs: string | null = null;

    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (event !== "INITIAL_SESSION" && event !== "SIGNED_IN" && event !== "SIGNED_OUT") return;
      const next = session?.user.email ?? null;
      setEmail(next);
      // Drop what is left of the sign-in link from the address bar.
      if (next && window.location.href.includes("#")) window.history.replaceState(null, "", window.location.pathname + window.location.search);
      if (next === connectedAs) return;
      connectedAs = next;
      // Supabase asks that no other auth call runs inside this callback, so the sync starts just after.
      window.setTimeout(() => {
        if (next) void plannerStore.connect(supabaseRemote(client));
        else plannerStore.disconnect();
      }, 0);
    });

    const refresh = () => {
      if (connectedAs && document.visibilityState === "visible") void plannerStore.refresh();
    };
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
      plannerStore.disconnect();
    };
  }, []);

  return email;
}
