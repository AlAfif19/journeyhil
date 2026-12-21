import { toMinutes } from "./jakartaTime";

export type CalendarCategory = "kuliah" | "hmtl" | "dpm" | "teater" | "main" | "pribadi" | "lainnya";

/** Colours from the Kuromi colour-code reference; light ones carry dark text. */
export const calendarCategories: { id: CalendarCategory; label: string; color: string; ink: string }[] = [
  { id: "kuliah", label: "Kuliah", color: "#2b1e3d", ink: "#fffafd" },
  { id: "hmtl", label: "HMTL", color: "#4f2956", ink: "#fffafd" },
  { id: "dpm", label: "DPM", color: "#3c2857", ink: "#fffafd" },
  { id: "teater", label: "Teater", color: "#a38fbe", ink: "#2b1e3d" },
  { id: "main", label: "Main bareng", color: "#c597b8", ink: "#2b1e3d" },
  { id: "pribadi", label: "Pribadi", color: "#ceb7e1", ink: "#2b1e3d" },
  { id: "lainnya", label: "Lainnya", color: "#e5cbd8", ink: "#2b1e3d" },
];

export const categoryById = Object.fromEntries(calendarCategories.map((c) => [c.id, c])) as Record<
  CalendarCategory,
  (typeof calendarCategories)[number]
>;

export type CalendarEvent = {
  /** First day. */
  date: string;
  /** Last day; missing on single-day entries made before ranges existed. */
  endDate?: string;
  /** No times: the whole of each day. */
  allDay?: boolean;
  start: string;
  end: string;
  title: string;
  category: CalendarCategory;
  createdAt: string;
};

/** The visible part of each day. */
export const firstHour = 6;
export const lastHour = 22;
const span = (lastHour - firstHour) * 60;

export type Placed = { id: string; top: number; height: number; lane: number; lanes: number };

/**
 * Positions a day's events as percentages of the day column. Events that overlap share the width,
 * side by side, the way a calendar app shows them.
 */
export function layoutDay(events: { id: string; start: string; end: string }[]): Placed[] {
  const items = events
    .map((event) => {
      // Anything starting after the visible day is shown at its very end.
      const start = Math.min(Math.max(toMinutes(event.start), firstHour * 60), lastHour * 60 - 30);
      const end = Math.min(Math.max(toMinutes(event.end), toMinutes(event.start) + 30), lastHour * 60);
      return { id: event.id, start, end: Math.max(end, start + 15) };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const placed: Placed[] = [];
  let group: (typeof items[number] & { lane: number })[] = [];
  let groupEnd = -1;

  const closeGroup = () => {
    const lanes = Math.max(1, ...group.map((g) => g.lane + 1));
    for (const g of group) {
      placed.push({
        id: g.id,
        top: ((g.start - firstHour * 60) / span) * 100,
        height: ((g.end - g.start) / span) * 100,
        lane: g.lane,
        lanes,
      });
    }
    group = [];
  };

  for (const item of items) {
    if (item.start >= groupEnd && group.length) closeGroup();
    const laneEnds = new Map<number, number>();
    for (const g of group) laneEnds.set(g.lane, Math.max(laneEnds.get(g.lane) ?? 0, g.end));
    let lane = 0;
    while ((laneEnds.get(lane) ?? -1) > item.start) lane += 1;
    group.push({ ...item, lane });
    groupEnd = Math.max(groupEnd, item.end);
  }
  if (group.length) closeGroup();
  return placed;
}

/** The hour a tap at `fraction` of the column height falls in, rounded down to the hour. */
export function hourAt(fraction: number) {
  const hour = Math.floor(firstHour + Math.min(Math.max(fraction, 0), 0.999) * (lastHour - firstHour));
  return `${String(hour).padStart(2, "0")}:00`;
}

export function plusHour(time: string) {
  const minutes = Math.min(toMinutes(time) + 60, 23 * 60 + 59);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
