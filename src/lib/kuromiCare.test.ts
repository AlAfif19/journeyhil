import { describe, expect, it } from "vitest";
import { GAME_STATS_STORAGE_KEY, initialGameStats } from "./game";
import { careFor, freshCare, isNewerCare, normalizeCare, readStoredCare, statsAt, writeStoredCare } from "./kuromiCare";

const at = (iso: string) => Date.parse(iso);

function memory() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

describe("Kuromi care over time", () => {
  const full = { hunger: 100, energy: 100, cleanliness: 100, happiness: 100, experience: 7 };
  const snapshot = { stats: full, caredAt: "2026-12-21T08:00:00.000Z" };

  it("drops with real time, the same on every device", () => {
    expect(statsAt(snapshot, at("2026-12-21T08:00:00Z"))).toEqual(full);
    expect(statsAt(snapshot, at("2026-12-21T10:00:00Z"))).toEqual({ hunger: 88, energy: 92, cleanliness: 90, happiness: 94, experience: 7 });
    expect(statsAt(snapshot, at("2026-12-23T08:00:00Z")).hunger).toBe(0);
  });

  it("never goes up because a clock runs behind", () => {
    expect(statsAt(snapshot, at("2026-12-21T07:00:00Z"))).toEqual(full);
  });

  it("feeds Kuromi as she is now and records the time", () => {
    const fed = careFor(snapshot, at("2026-12-21T18:00:00Z"), (s) => ({ ...s, hunger: s.hunger + 20 }));
    expect(fed.stats.hunger).toBe(60);
    expect(fed.caredAt).toBe("2026-12-21T18:00:00.000Z");
  });

  it("counts care from a device with a slow clock as the newest", () => {
    const fed = careFor(snapshot, at("2026-12-21T07:59:00Z"), (s) => s);
    expect(isNewerCare(fed, snapshot)).toBe(true);
  });

  it("keeps the Kuromi from the older version of the game", () => {
    const storage = memory();
    storage.setItem(GAME_STATS_STORAGE_KEY, JSON.stringify({ ...initialGameStats, hunger: 12 }));
    expect(readStoredCare(storage, at("2026-12-21T08:00:00Z"))?.stats.hunger).toBe(12);

    const saved = freshCare(at("2026-12-21T09:00:00Z"));
    writeStoredCare(storage, saved);
    expect(readStoredCare(storage, at("2026-12-21T09:00:00Z"))).toEqual(saved);
  });

  it("rejects broken data", () => {
    expect(normalizeCare({ stats: {}, caredAt: "nope" })).toBeNull();
    expect(normalizeCare(null)).toBeNull();
  });
});
