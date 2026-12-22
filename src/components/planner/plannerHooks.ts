import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { jakartaNow } from "../../lib/jakartaTime";
import { browserStorage, PlannerStore, SHARED_SPACE, type PlannerKind, type PlannerRecord } from "../../lib/plannerStore";
import { fetchMembers, supabase, supabaseRemote } from "../../lib/supabase";

export const plannerStore = new PlannerStore(browserStorage());

export function usePlannerRecords<T>(kind: PlannerKind) {
  const records = useSyncExternalStore(plannerStore.subscribe, plannerStore.getRecords);
  const view = useSyncExternalStore(plannerStore.subscribe, plannerStore.getView);
  const space = plannerStore.space;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => plannerStore.list<T>(kind, space), [records, kind, view, space]);
}

/** What is on screen and whether it can be changed, plus a way to name who wrote an entry. */
export function useSpaceView(kind?: PlannerKind) {
  const view = useSyncExternalStore(plannerStore.subscribe, plannerStore.getView);
  useSyncExternalStore(plannerStore.subscribe, () => plannerStore.members);
  const members = plannerStore.members;
  return {
    view,
    readOnly: kind ? !plannerStore.canWriteKind(kind) : !plannerStore.canWrite,
    isShared: plannerStore.space === SHARED_SPACE,
    nameOf: (email?: string) => members.find((m) => m.email === email)?.name ?? "kamu",
    /** Someone other than the planner's owner changed this entry last (or, when shared, someone other than its writer). */
    editedByOther: (record: Pick<PlannerRecord, "updatedBy" | "createdBy" | "space">) => {
      if (!record.updatedBy) return null;
      const owner = record.space === SHARED_SPACE ? record.createdBy : record.space;
      return record.updatedBy !== owner ? record.updatedBy : null;
    },
  };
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
      window.setTimeout(async () => {
        if (next) {
          plannerStore.setIdentity(next, await fetchMembers(client));
          void plannerStore.connect(supabaseRemote(client));
        } else {
          plannerStore.disconnect();
          plannerStore.setIdentity(null);
        }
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
