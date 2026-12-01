import { gameStations, type GameStationId } from "./game";

export type Point = { x: number; y: number };

// The room art is cropped differently on narrow screens, so a few spots sit elsewhere.
const compactSpots: Partial<Record<GameStationId | "home", Point>> = {
  bed: { x: 21, y: 49 },
  home: { x: 46, y: 54 },
};
const home: Point = { x: 50, y: 54 };

const msPerPercent = 52;
const minWalkMs = 420;
const maxWalkMs = 2400;

export function spotFor(target: GameStationId | "home", isCompact: boolean): Point {
  const compact = isCompact ? compactSpots[target] : undefined;
  if (compact) return compact;
  return gameStations.find((station) => station.id === target)?.spritePosition ?? home;
}

/** Farther walks take longer, so Kuromi always moves at about the same pace. */
export function walkDuration(from: Point, to: Point) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  if (distance < 1) return 0;
  return Math.round(Math.min(maxWalkMs, Math.max(minWalkMs, distance * msPerPercent)));
}

/** Faces where Kuromi is really heading, from wherever it stands right now. */
export function walkDirection(from: Point, to: Point): "left" | "right" {
  return to.x < from.x ? "left" : "right";
}
