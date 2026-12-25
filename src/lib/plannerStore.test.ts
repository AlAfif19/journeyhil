import { describe, expect, it } from "vitest";
import { PlannerStore, type PlannerRecord, type RecordStorage, type RemoteStore } from "./plannerStore";

function memoryStorage(): RecordStorage & { value: string | null } {
  const box = { value: null as string | null };
  return Object.assign(box, { read: () => box.value, write: (value: string) => (box.value = value) });
}

function fakeRemote(rows: PlannerRecord[] = []) {
  const table = new Map(rows.map((row) => [row.id, row]));
  const listeners = new Set<(record: PlannerRecord) => void>();
  const remote: RemoteStore & { table: typeof table; fail: unknown; emit(record: PlannerRecord): void } = {
    table,
    fail: null,
    async pull() {
      if (remote.fail) throw remote.fail;
      return [...table.values()];
    },
    async push(records) {
      if (remote.fail) throw remote.fail;
      for (const record of records) {
        const current = table.get(record.id);
        if (!current || Date.parse(record.updatedAt) >= Date.parse(current.updatedAt)) table.set(record.id, record);
      }
    },
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    emit(record) {
      listeners.forEach((listener) => listener(record));
    },
  };
  return remote;
}

function clockFrom(start: string) {
  let now = Date.parse(start);
  return () => new Date((now += 1000)).toISOString();
}

let ids = 0;
const newId = () => `id-${++ids}`;
const flushTasks = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("PlannerStore", () => {
  it("saves on the device before any sign-in and keeps it after a reload", () => {
    const storage = memoryStorage();
    const store = new PlannerStore(storage, clockFrom("2026-12-21T00:00:00Z"), newId);
    const id = store.put("todo", { text: "Laporan praktikum" });

    const reloaded = new PlannerStore(storage);
    expect(reloaded.list("todo").map((r) => r.id)).toEqual([id]);
    expect(reloaded.pendingCount).toBe(1);
    expect(reloaded.status).toBe("local");
  });

  it("uploads what was made offline on first sign-in", async () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T00:00:00Z"), newId);
    const id = store.put("todo", { text: "Beli stiker" });
    const remote = fakeRemote();

    await store.connect(remote);

    expect(remote.table.get(id)?.data).toEqual({ text: "Beli stiker" });
    expect(store.pendingCount).toBe(0);
    expect(store.status).toBe("synced");
  });

  it("keeps the later edit when both sides changed the same entry", async () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T10:00:00Z"), newId);
    const id = store.put("todo", { text: "versi HP ini" });
    const remote = fakeRemote([
      { id, kind: "todo", data: { text: "versi lama di server" }, deleted: false, updatedAt: "2026-12-21T09:00:00Z" },
    ]);

    await store.connect(remote);

    expect(store.list<{ text: string }>("todo")[0].data.text).toBe("versi HP ini");
    expect(remote.table.get(id)?.data).toEqual({ text: "versi HP ini" });
  });

  it("takes a newer edit from the other device and drops the older local one", async () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T08:00:00Z"), newId);
    const id = store.put("todo", { text: "lama" });
    const remote = fakeRemote([{ id, kind: "todo", data: { text: "baru" }, deleted: false, updatedAt: "2026-12-21T12:00:00Z" }]);

    await store.connect(remote);

    expect(store.list<{ text: string }>("todo")[0].data.text).toBe("baru");
    expect(store.pendingCount).toBe(0);
  });

  it("shows live changes from the other device and spreads deletions", async () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T08:00:00Z"), newId);
    const remote = fakeRemote();
    await store.connect(remote);

    remote.emit({ id: "x", kind: "habit", data: { name: "Minum air" }, deleted: false, updatedAt: "2026-12-21T09:00:00Z" });
    expect(store.list("habit")).toHaveLength(1);

    store.remove("x");
    await flushTasks();
    expect(store.list("habit")).toHaveLength(0);
    expect(remote.table.get("x")?.deleted).toBe(true);
  });

  it("keeps changes waiting while offline and sends them when back", async () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T08:00:00Z"), newId);
    const remote = fakeRemote();
    await store.connect(remote);

    remote.fail = new Error("network");
    const id = store.put("todo", { text: "nanti" });
    await flushTasks();
    expect(store.status).toBe("offline");
    expect(store.pendingCount).toBe(1);

    remote.fail = null;
    await store.refresh();
    expect(store.status).toBe("synced");
    expect(remote.table.has(id)).toBe(true);
  });

  it("reports an account without access instead of retrying forever", async () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T08:00:00Z"), newId);
    const remote = fakeRemote();
    remote.fail = { code: "42501", message: "new row violates row-level security policy" };

    await store.connect(remote);

    expect(store.status).toBe("denied");
  });

  it("still sends the rest when the database refuses one stale entry", async () => {
    const storage = memoryStorage();
    const me = "a@x.com";
    const stale: PlannerRecord = { id: "old", kind: "todo", data: { text: "lama" }, deleted: false, updatedAt: "2026-12-20T00:00:00Z", space: "h@x.com" };
    storage.write(JSON.stringify({ records: { old: stale }, dirty: ["old"] }));
    const store = new PlannerStore(storage, clockFrom("2026-12-21T08:00:00Z"), newId);
    store.setIdentity(me, [{ email: me, name: "A" }, { email: "h@x.com", name: "H" }]);
    store.setView("bareng");
    const remote = fakeRemote();
    const push = remote.push;
    remote.push = async (records) => {
      if (records.some((r) => r.space === "h@x.com")) throw { code: "42501", message: "row-level security" };
      return push(records);
    };

    const id = store.put("todo", { text: "fork braga" });
    await store.connect(remote);

    expect(remote.table.has(id)).toBe(true);
    expect(store.get("old")).toBeUndefined();
    expect(store.pendingCount).toBe(0);
    expect(store.status).toBe("synced");
  });

  it("edits an entry from the other device even when this clock runs behind", async () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T08:00:00Z"), newId);
    const remote = fakeRemote([{ id: "y", kind: "todo", data: { text: "dari laptop" }, deleted: false, updatedAt: "2026-12-21T09:00:00Z" }]);
    await store.connect(remote);

    store.put("todo", { text: "diubah di HP" }, "y");
    await flushTasks();

    expect(remote.table.get("y")?.data).toEqual({ text: "diubah di HP" });
    expect(Date.parse(remote.table.get("y")!.updatedAt)).toBeGreaterThan(Date.parse("2026-12-21T09:00:00Z"));
  });

  it("can bring back a deleted entry", () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T08:00:00Z"), newId);
    const id = store.put("todo", { text: "jangan hilang" });
    const before = store.get(id)!;
    store.remove(id);
    expect(store.get(id)).toBeUndefined();
    store.put(before.kind, before.data, id);
    expect(store.get(id)?.data).toEqual({ text: "jangan hilang" });
  });

  it("keeps each member's planner, the partner's read only, and a shared one", async () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T08:00:00Z"), newId);
    const before = store.put("todo", { text: "ditulis sebelum login" });
    const members = [
      { email: "a@x.id", name: "Alafif" },
      { email: "h@x.id", name: "Hilfia" },
    ];
    const remote = fakeRemote([
      { id: "h1", kind: "todo", data: { text: "punya Hilfia" }, deleted: false, updatedAt: "2026-12-21T07:00:00Z", space: "h@x.id", createdBy: "h@x.id" },
      { id: "b1", kind: "todo", data: { text: "rencana bareng" }, deleted: false, updatedAt: "2026-12-21T07:00:00Z", space: "bareng", createdBy: "h@x.id" },
    ]);

    store.setIdentity("a@x.id", members);
    await store.connect(remote);
    expect(store.list("todo").map((r) => r.id)).toEqual([before]);
    expect(remote.table.get(before)?.space).toBe("a@x.id");

    store.setView("partner");
    expect(store.list("todo").map((r) => r.id)).toEqual(["h1"]);
    expect(store.canWrite).toBe(false);
    store.put("todo", { text: "coba ubah" }, "h1");
    store.remove("h1");
    expect(store.get("h1")?.data).toEqual({ text: "punya Hilfia" });

    store.setView("bareng");
    const mine = store.put("todo", { text: "tambahan Alafif" });
    store.put("todo", { text: "rencana bareng, diubah Alafif" }, "b1");
    await flushTasks();
    expect(store.list("todo")).toHaveLength(2);
    expect(store.get(mine)).toMatchObject({ space: "bareng", createdBy: "a@x.id" });
    expect(store.get("b1")).toMatchObject({ space: "bareng", createdBy: "h@x.id" });
  });

  it("lets a member change the partner's schedule, and records who changed it", async () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-22T08:00:00Z"), newId);
    const remote = fakeRemote([
      { id: "kelas", kind: "schedule", data: { subject: "Kimia" }, deleted: false, updatedAt: "2026-12-22T07:00:00Z", space: "h@x.id", createdBy: "h@x.id", updatedBy: "h@x.id" },
      { id: "tugas", kind: "todo", data: { text: "punya Hilfia" }, deleted: false, updatedAt: "2026-12-22T07:00:00Z", space: "h@x.id", createdBy: "h@x.id" },
    ]);
    store.setIdentity("a@x.id", [
      { email: "a@x.id", name: "Alafif" },
      { email: "h@x.id", name: "Hilfia" },
    ]);
    await store.connect(remote);
    store.setView("partner");

    store.put("schedule", { subject: "Kimia Lingkungan" }, "kelas");
    const added = store.put("schedule", { subject: "Hidrologi" });
    store.put("todo", { text: "diubah?" }, "tugas");
    await flushTasks();

    expect(store.get("kelas")).toMatchObject({ data: { subject: "Kimia Lingkungan" }, space: "h@x.id", createdBy: "h@x.id", updatedBy: "a@x.id" });
    expect(store.get(added)).toMatchObject({ space: "h@x.id", updatedBy: "a@x.id" });
    expect(store.get("tugas")?.data).toEqual({ text: "punya Hilfia" });
    expect(remote.table.get("kelas")?.updatedBy).toBe("a@x.id");
  });

  it("shows only your own planner when signed out", () => {
    const store = new PlannerStore(memoryStorage(), clockFrom("2026-12-21T08:00:00Z"), newId);
    store.setView("bareng");
    expect(store.getView()).toBe("mine");
  });

  it("recovers from a corrupted saved copy", () => {
    const storage = memoryStorage();
    storage.value = "{not json";
    const store = new PlannerStore(storage);
    expect(store.list("todo")).toEqual([]);
  });
});
