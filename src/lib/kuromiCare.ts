import { GAME_STATS_STORAGE_KEY, initialGameStats, normalizeGameStats, type GameStats } from "./game";

/** Kuromi's stats as they were at `caredAt`. What they are now is worked out from the time since. */
export type CareSnapshot = { stats: GameStats; caredAt: string };

/**
 * Points lost per hour, whether or not anyone has the page open. Hunger runs out in about
 * 17 hours, so Kuromi needs looking after about once a day.
 */
export const decayPerHour = { hunger: 6, energy: 4, cleanliness: 5, happiness: 3 } as const;

export const CARE_STORAGE_KEY = "journeyhil:kuromi-care:v2";

const hour = 3_600_000;

function time(value: string) {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function statsAt(snapshot: CareSnapshot, nowMs: number): GameStats {
  const hours = Math.max(0, (nowMs - time(snapshot.caredAt)) / hour);
  const drop = (value: number, rate: number) => Math.max(0, Math.min(100, Math.round(value - rate * hours)));
  return {
    hunger: drop(snapshot.stats.hunger, decayPerHour.hunger),
    energy: drop(snapshot.stats.energy, decayPerHour.energy),
    cleanliness: drop(snapshot.stats.cleanliness, decayPerHour.cleanliness),
    happiness: drop(snapshot.stats.happiness, decayPerHour.happiness),
    experience: snapshot.stats.experience,
  };
}

/** Applies a care action to Kuromi as it is right now. */
export function careFor(snapshot: CareSnapshot, nowMs: number, change: (stats: GameStats) => GameStats): CareSnapshot {
  // A device whose clock runs behind must still record this as the latest care.
  const at = Math.max(nowMs, time(snapshot.caredAt) + 1);
  return { stats: normalizeGameStats(change(statsAt(snapshot, at))), caredAt: new Date(at).toISOString() };
}

export function freshCare(nowMs: number, stats: GameStats = initialGameStats): CareSnapshot {
  return { stats: normalizeGameStats(stats), caredAt: new Date(nowMs).toISOString() };
}

export function isNewerCare(incoming: CareSnapshot, current: CareSnapshot) {
  return time(incoming.caredAt) > time(current.caredAt);
}

export function normalizeCare(value: unknown): CareSnapshot | null {
  const source = value as Partial<CareSnapshot> | null;
  if (!source || typeof source.caredAt !== "string" || Number.isNaN(Date.parse(source.caredAt))) return null;
  return { stats: normalizeGameStats(source.stats), caredAt: new Date(source.caredAt).toISOString() };
}

type CareStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Reads the saved Kuromi, carrying over stats saved by the older version of the game. */
export function readStoredCare(storage: CareStorage, nowMs: number): CareSnapshot | null {
  try {
    const saved = normalizeCare(JSON.parse(storage.getItem(CARE_STORAGE_KEY) ?? "null"));
    if (saved) return saved;
  } catch {
    storage.removeItem(CARE_STORAGE_KEY);
  }
  try {
    const old = storage.getItem(GAME_STATS_STORAGE_KEY);
    if (old) return freshCare(nowMs, normalizeGameStats(JSON.parse(old)));
  } catch {
    storage.removeItem(GAME_STATS_STORAGE_KEY);
  }
  return null;
}

export function writeStoredCare(storage: CareStorage, snapshot: CareSnapshot) {
  storage.setItem(CARE_STORAGE_KEY, JSON.stringify(snapshot));
}

export function clearStoredCare(storage: CareStorage) {
  storage.removeItem(CARE_STORAGE_KEY);
  storage.removeItem(GAME_STATS_STORAGE_KEY);
}
