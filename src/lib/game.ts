import { assetPaths, kuromiMoodSprites } from "../data/assets";
import type { GameActionId } from "../data/journey";

export type GameStats = {
  hunger: number;
  energy: number;
  cleanliness: number;
  happiness: number;
  experience: number;
};

export type GameMood = "happy" | "sad" | "sleepy" | "dirty" | "angry";
export type GameStationId = "bed" | "bath" | "toy";
export type GameStationActionId = Exclude<GameActionId, "eat">;
export type FoodItemId = "strawberry" | "iceCream" | "cake" | "milk" | "pudding" | "donut" | "cookies" | "drink";

export type GameState = {
  stats: GameStats;
  mood: GameMood;
  activeAction: GameActionId | null;
  activeStation: GameStationId | null;
};

export type StatEffect = Partial<GameStats>;
type GameStatsKey = keyof GameStats;

export type FoodItem = {
  id: FoodItemId;
  label: string;
  asset: string;
  effect: StatEffect;
};

export type GameStation = {
  id: GameStationId;
  label: string;
  titleAsset: string;
  position: { x: number; y: number };
  spritePosition: { x: number; y: number };
  action: GameStationActionId;
};

export const initialGameStats: GameStats = {
  hunger: 82,
  energy: 78,
  cleanliness: 86,
  happiness: 88,
  experience: 0,
};

export const initialGameState: GameState = {
  stats: initialGameStats,
  mood: "happy",
  activeAction: null,
  activeStation: null,
};

export const GAME_STATS_STORAGE_KEY = "journeyhil:kuromi-care-stats:v1";
export const GAME_STATS_QUERY_PARAM = "gameStats";

export const foodItems: FoodItem[] = [
  { id: "strawberry", label: "Strawberry", asset: assetPaths.game.strawberry, effect: { hunger: 18, happiness: 8 } },
  { id: "iceCream", label: "Ice Cream", asset: assetPaths.game.iceCream, effect: { hunger: 12, happiness: 22 } },
  { id: "cake", label: "Cake", asset: "/assets/processed/game/cake.png", effect: { hunger: 26, happiness: 14 } },
  { id: "milk", label: "Milk", asset: "/assets/processed/game/milk.png", effect: { hunger: 16, energy: 8 } },
  { id: "pudding", label: "Pudding", asset: "/assets/processed/game/pudding.png", effect: { hunger: 14, happiness: 16 } },
  { id: "donut", label: "Donut", asset: "/assets/processed/game/donut.png", effect: { hunger: 20, happiness: 12 } },
  { id: "cookies", label: "Cookies", asset: "/assets/processed/game/cookies.png", effect: { hunger: 14, happiness: 10 } },
  { id: "drink", label: "Drink", asset: "/assets/processed/game/drink.png", effect: { hunger: 8, energy: 10 } },
];

export const gameStations: GameStation[] = [
  {
    id: "bed",
    label: "Bed",
    titleAsset: "/assets/processed/game/title-bed.png",
    position: { x: 31, y: 29 },
    spritePosition: { x: 31, y: 49 },
    action: "sleep",
  },
  {
    id: "bath",
    label: "Bath",
    titleAsset: "/assets/processed/game/title-bath.png",
    position: { x: 66, y: 66 },
    spritePosition: { x: 66, y: 89 },
    action: "bath",
  },
  {
    id: "toy",
    label: "Toy",
    titleAsset: "/assets/processed/game/title-toy.png",
    position: { x: 29, y: 62 },
    spritePosition: { x: 27, y: 88 },
    action: "play",
  },
];

export function clampStat(value: number) {
  return Math.max(0, Math.min(100, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeStatValue(value: unknown, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return clampStat(Math.round(value));
}

export function normalizeGameStats(value: unknown): GameStats {
  const source = isRecord(value) ? value : {};
  const keys: GameStatsKey[] = ["hunger", "energy", "cleanliness", "happiness", "experience"];

  return keys.reduce((stats, key) => {
    stats[key] = normalizeStatValue(source[key], initialGameStats[key]);
    return stats;
  }, {} as GameStats);
}

export function stateFromStats(stats: unknown): GameState {
  const normalizedStats = normalizeGameStats(stats);

  return {
    stats: normalizedStats,
    mood: moodForStats(normalizedStats),
    activeAction: null,
    activeStation: null,
  };
}

function encodeBase64Url(value: string) {
  const base64 =
    typeof btoa === "function" ? btoa(value) : Buffer.from(value, "utf-8").toString("base64");

  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");

  return typeof atob === "function" ? atob(padded) : Buffer.from(padded, "base64").toString("utf-8");
}

export function encodeSharedGameStats(stats: GameStats) {
  return encodeBase64Url(JSON.stringify(normalizeGameStats(stats)));
}

export function decodeSharedGameStats(value: string | null): GameStats | null {
  if (!value) return null;

  try {
    return normalizeGameStats(JSON.parse(decodeBase64Url(value)));
  } catch {
    return null;
  }
}

export function readSharedGameStats(href: string): GameStats | null {
  return decodeSharedGameStats(new URL(href).searchParams.get(GAME_STATS_QUERY_PARAM));
}

/** A link that opens on the game and shows Kuromi exactly as it is now. */
export function sharedGameUrl(href: string, stats: GameStats) {
  const url = new URL(href);
  url.searchParams.set(GAME_STATS_QUERY_PARAM, encodeSharedGameStats(stats));
  url.hash = "game";
  return url.toString();
}

export function withoutSharedStats(href: string) {
  const url = new URL(href);
  url.searchParams.delete(GAME_STATS_QUERY_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function readStoredGameStats(storage: Pick<Storage, "getItem" | "removeItem">): GameStats | null {
  const saved = storage.getItem(GAME_STATS_STORAGE_KEY);
  if (!saved) return null;

  try {
    return normalizeGameStats(JSON.parse(saved));
  } catch {
    storage.removeItem(GAME_STATS_STORAGE_KEY);
    return null;
  }
}

export function writeStoredGameStats(storage: Pick<Storage, "setItem">, stats: GameStats) {
  storage.setItem(GAME_STATS_STORAGE_KEY, JSON.stringify(normalizeGameStats(stats)));
}

export function clearStoredGameStats(storage: Pick<Storage, "removeItem">) {
  storage.removeItem(GAME_STATS_STORAGE_KEY);
}

export function applyEffects(stats: GameStats, effect: StatEffect): GameStats {
  return {
    hunger: clampStat(stats.hunger + (effect.hunger ?? 0)),
    energy: clampStat(stats.energy + (effect.energy ?? 0)),
    cleanliness: clampStat(stats.cleanliness + (effect.cleanliness ?? 0)),
    happiness: clampStat(stats.happiness + (effect.happiness ?? 0)),
    experience: clampStat(stats.experience + (effect.experience ?? 0)),
  };
}

export function decayStats(stats: GameStats): GameStats {
  return applyEffects(stats, {
    hunger: -5,
    energy: -3,
    cleanliness: -4,
    happiness: -2,
  });
}

export function moodForStats(stats: GameStats): GameMood {
  if (stats.cleanliness < 25) return "dirty";
  if (stats.hunger < 25) return "sad";
  if (stats.energy < 25) return "sleepy";
  if (stats.happiness < 25) return "angry";
  return "happy";
}

export const moodLabels: Record<GameMood, string> = {
  happy: "senang",
  sad: "sedih karena lapar",
  sleepy: "ngantuk",
  dirty: "kotor, mau mandi",
  angry: "ngambek",
};

export function updateMood(state: Omit<GameState, "mood">): GameState {
  return {
    ...state,
    mood: moodForStats(state.stats),
  };
}

export function applyFoodItem(state: GameState, foodId: FoodItemId): GameState {
  const food = foodItems.find((item) => item.id === foodId);
  if (!food) return state;

  return updateMood({
    stats: applyEffects(state.stats, food.effect),
    activeAction: "eat",
    activeStation: null,
  });
}

export function applyStationAction(state: GameState, stationId: GameStationId): GameState {
  if (stationId === "bed") {
    return updateMood({
      stats: applyEffects(state.stats, { energy: 35, happiness: 4 }),
      activeAction: "sleep",
      activeStation: "bed",
    });
  }

  if (stationId === "bath") {
    return updateMood({
      stats: applyEffects(state.stats, { cleanliness: 95, happiness: 8 }),
      activeAction: "bath",
      activeStation: "bath",
    });
  }

  if (stationId === "toy") {
    return updateMood({
      stats: applyEffects(state.stats, { happiness: 30, energy: -4 }),
      activeAction: "play",
      activeStation: "toy",
    });
  }

  return state;
}

export function resolveKuromiSprite(state: Pick<GameState, "mood" | "activeAction">) {
  if (state.activeAction === "eat") return kuromiMoodSprites.eat;
  if (state.activeAction === "bath") return kuromiMoodSprites.bath;
  if (state.activeAction === "play") return kuromiMoodSprites.play;
  if (state.activeAction === "sleep") return kuromiMoodSprites.sleepy;

  if (state.mood === "dirty") return kuromiMoodSprites.dirty;
  if (state.mood === "sad") return kuromiMoodSprites.sad;
  if (state.mood === "sleepy") return kuromiMoodSprites.sleepy;
  if (state.mood === "angry") return kuromiMoodSprites.angry;
  return kuromiMoodSprites.happy;
}
