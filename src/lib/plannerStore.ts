export type PlannerKind = "schedule" | "todo" | "habit" | "wish" | "calendar" | "journal" | "daily" | "shopping" | "note";

export type PlannerRecord<T = unknown> = {
  id: string;
  kind: PlannerKind;
  data: T;
  deleted: boolean;
  updatedAt: string;
  /** "bareng" for the shared planner, otherwise the owner's email ("local" before signing in). */
  space?: string;
  /** Email of whoever first wrote it. */
  createdBy?: string;
  /** Email of whoever changed it last. */
  updatedBy?: string;
};

/** Parts of the partner's planner the other member may also change; each change is marked with who made it. */
export const PARTNER_EDITABLE: ReadonlySet<PlannerKind> = new Set(["schedule"]);

/** Which planner is on screen: your own, your partner's (read only) or the shared one. */
export type PlannerView = "mine" | "partner" | "bareng";
export type Member = { email: string; name: string };

export const LOCAL_SPACE = "local";
export const SHARED_SPACE = "bareng";

/** Where the planner keeps its own copy, so it works offline and before signing in. */
export type RecordStorage = {
  read(): string | null;
  write(value: string): void;
};

/** The shared database. Kept as an interface so the sync rules can be tested without a network. */
export type RemoteStore = {
  pull(): Promise<PlannerRecord[]>;
  push(records: PlannerRecord[]): Promise<void>;
  subscribe(onChange: (record: PlannerRecord) => void): () => void;
};

export type SyncStatus = "local" | "syncing" | "synced" | "offline" | "denied";

type Snapshot = {
  records: Record<string, PlannerRecord>;
  /** Changes made here that the database has not confirmed yet. */
  dirty: string[];
};

export const PLANNER_STORAGE_KEY = "journeyhil:planner:v1";

const emptySnapshot: Snapshot = { records: {}, dirty: [] };

function time(value: string) {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/** True when `incoming` is a later edit than `current`, so it should replace it. */
export function isNewer(incoming: PlannerRecord, current: PlannerRecord | undefined) {
  return !current || time(incoming.updatedAt) > time(current.updatedAt);
}

function readSnapshot(storage: RecordStorage): Snapshot {
  try {
    const parsed = JSON.parse(storage.read() ?? "null") as Snapshot | null;
    if (parsed && typeof parsed.records === "object" && Array.isArray(parsed.dirty)) return parsed;
  } catch {
    // A broken copy is replaced by an empty one below.
  }
  return emptySnapshot;
}

export class PlannerStore {
  private snapshot: Snapshot;
  private listeners = new Set<() => void>();
  private remote: RemoteStore | null = null;
  private unsubscribe: (() => void) | null = null;
  private flushing: Promise<void> | null = null;
  private syncStatus: SyncStatus = "local";

  constructor(
    private storage: RecordStorage,
    private clock: () => string = () => new Date().toISOString(),
    private newId: () => string = () => crypto.randomUUID(),
  ) {
    this.snapshot = readSnapshot(storage);
  }

  get status() {
    return this.syncStatus;
  }

  get pendingCount() {
    return this.snapshot.dirty.length;
  }

  /** Returns the same array until something changes, as React's useSyncExternalStore expects. */
  getRecords = () => this.snapshot.records;

  private me = LOCAL_SPACE;
  private partner: string | null = null;
  private memberList: Member[] = [];
  private currentView: PlannerView = "mine";

  getView = () => this.currentView;

  get members() {
    return this.memberList;
  }

  get identity() {
    return { me: this.me, partner: this.partner };
  }

  /** The stored space name for what is on screen. */
  get space() {
    if (this.currentView === "bareng") return SHARED_SPACE;
    if (this.currentView === "partner") return this.partner ?? this.me;
    return this.me;
  }

  get canWrite() {
    return this.currentView !== "partner";
  }

  canWriteKind(kind: PlannerKind) {
    return this.canWrite || PARTNER_EDITABLE.has(kind);
  }

  setView(view: PlannerView) {
    if (view === this.currentView || (view !== "mine" && this.me === LOCAL_SPACE)) return;
    this.currentView = view;
    this.emit();
  }

  /** Called on sign-in and sign-out. What was written before signing in becomes the member's own. */
  setIdentity(me: string | null, members: Member[] = []) {
    this.me = me ?? LOCAL_SPACE;
    this.memberList = members;
    this.partner = me ? (members.find((m) => m.email !== me)?.email ?? null) : null;
    if (!me) this.currentView = "mine";

    if (me) {
      let records = this.snapshot.records;
      let dirty = this.snapshot.dirty;
      for (const record of Object.values(records)) {
        if ((record.space ?? LOCAL_SPACE) !== LOCAL_SPACE) continue;
        records = { ...records, [record.id]: { ...record, space: me, createdBy: me } };
        if (!dirty.includes(record.id)) dirty = [...dirty, record.id];
      }
      if (records !== this.snapshot.records) {
        this.commit({ records, dirty });
        return;
      }
    }
    this.emit();
  }

  get(id: string): PlannerRecord | undefined {
    const record = this.snapshot.records[id];
    return record && !record.deleted ? record : undefined;
  }

  list<T>(kind: PlannerKind, space = this.space): PlannerRecord<T>[] {
    return Object.values(this.snapshot.records).filter(
      (record): record is PlannerRecord<T> => record.kind === kind && !record.deleted && (record.space ?? LOCAL_SPACE) === space,
    );
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  put<T>(kind: PlannerKind, data: T, id?: string) {
    const recordId = id ?? this.newId();
    if (!this.canWriteKind(kind)) return recordId;
    const current = this.snapshot.records[recordId];
    const record: PlannerRecord<T> = {
      id: recordId,
      kind,
      data,
      deleted: false,
      updatedAt: this.stamp(recordId),
      // An edit keeps the entry where it is and who wrote it.
      space: current?.space ?? this.space,
      createdBy: current?.createdBy ?? this.me,
      updatedBy: this.me,
    };
    this.applyLocal(record);
    return record.id;
  }

  remove(id: string) {
    const current = this.snapshot.records[id];
    if (!current || !this.canWriteKind(current.kind)) return;
    this.applyLocal({ ...current, deleted: true, updatedAt: this.stamp(id), updatedBy: this.me });
  }

  /** Takes in records from the database, keeping whichever side was edited last. */
  merge(incoming: PlannerRecord[]) {
    let records = this.snapshot.records;
    let dirty = this.snapshot.dirty;
    for (const record of incoming) {
      if (!isNewer(record, records[record.id])) continue;
      records = { ...records, [record.id]: record };
      dirty = dirty.filter((id) => id !== record.id);
    }
    if (records !== this.snapshot.records) this.commit({ records, dirty });
  }

  async connect(remote: RemoteStore) {
    this.disconnect();
    this.remote = remote;
    await this.refresh();
    if (this.remote === remote && this.syncStatus !== "denied") {
      this.unsubscribe = remote.subscribe((record) => this.merge([record]));
    }
  }

  /** Pulls everything and sends what is waiting; used on connect and whenever the page comes back online. */
  async refresh() {
    const remote = this.remote;
    if (!remote) return;
    this.setStatus("syncing");
    try {
      const rows = await remote.pull();
      if (this.remote !== remote) return;
      this.merge(rows);
      await this.flush();
    } catch (error) {
      if (this.remote === remote) this.setStatus(isDenied(error) ? "denied" : "offline");
    }
  }

  disconnect() {
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.remote = null;
    this.setStatus("local");
  }

  async flush(): Promise<void> {
    if (this.flushing) return this.flushing;
    const remote = this.remote;
    if (!remote) return;
    // Stored before awaiting, so a call made while this one runs waits for it instead of starting another.
    const run = this.sendPending(remote);
    this.flushing = run;
    try {
      await run;
    } finally {
      if (this.flushing === run) this.flushing = null;
    }
  }

  private async sendPending(remote: RemoteStore) {
    try {
      while (this.remote === remote && this.snapshot.dirty.length > 0) {
        const sent = this.snapshot.dirty.map((id) => this.snapshot.records[id]).filter(Boolean);
        await this.pushAllowed(remote, sent);
        // Anything edited again while the request was out stays waiting for the next round.
        const confirmed = new Set(sent.filter((r) => this.snapshot.records[r.id]?.updatedAt === r.updatedAt).map((r) => r.id));
        this.commit({ records: this.snapshot.records, dirty: this.snapshot.dirty.filter((id) => !confirmed.has(id)) });
        if (confirmed.size === 0) break;
      }
      if (this.remote === remote) this.setStatus("synced");
    } catch (error) {
      if (this.remote === remote) this.setStatus(isDenied(error) ? "denied" : "offline");
    }
  }

  /**
   * One entry the database refuses (say, a stale copy from the partner's planner) must not hold back
   * the rest. For a member, refused entries are sent one by one, dropped here and taken back from the database.
   */
  private async pushAllowed(remote: RemoteStore, sent: PlannerRecord[]) {
    try {
      await remote.push(sent);
      return;
    } catch (error) {
      const isMember = this.memberList.some((m) => m.email === this.me);
      if (!isMember || (error as { code?: string } | null)?.code !== "42501") throw error;
    }
    const refused = new Set<string>();
    for (const record of sent) {
      try {
        await remote.push([record]);
      } catch (error) {
        if ((error as { code?: string } | null)?.code !== "42501") throw error;
        refused.add(record.id);
      }
    }
    const records = { ...this.snapshot.records };
    refused.forEach((id) => delete records[id]);
    this.commit({ records, dirty: this.snapshot.dirty.filter((id) => !refused.has(id)) });
    this.merge(await remote.pull());
  }

  /** A device whose clock runs behind must still produce a later time than the entry it edits. */
  private stamp(id: string) {
    const now = this.clock();
    const current = this.snapshot.records[id];
    if (!current || time(now) > time(current.updatedAt)) return now;
    return new Date(time(current.updatedAt) + 1).toISOString();
  }

  private applyLocal(record: PlannerRecord) {
    const dirty = this.snapshot.dirty.includes(record.id) ? this.snapshot.dirty : [...this.snapshot.dirty, record.id];
    this.commit({ records: { ...this.snapshot.records, [record.id]: record }, dirty });
    void this.flush();
  }

  private commit(snapshot: Snapshot) {
    this.snapshot = snapshot;
    try {
      this.storage.write(JSON.stringify(snapshot));
    } catch {
      // Full or blocked storage: keep working from memory.
    }
    this.emit();
  }

  private setStatus(status: SyncStatus) {
    if (this.syncStatus === status) return;
    this.syncStatus = status;
    this.emit();
  }

  private emit() {
    this.listeners.forEach((listener) => listener());
  }
}

/** Row-level security refuses the write when the account is not one of the two members. */
function isDenied(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  return code === "42501" || code === "PGRST301";
}

export function browserStorage(key = PLANNER_STORAGE_KEY): RecordStorage {
  return {
    read: () => window.localStorage.getItem(key),
    write: (value) => window.localStorage.setItem(key, value),
  };
}
