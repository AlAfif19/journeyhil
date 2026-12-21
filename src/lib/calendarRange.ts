import { addDays, weekStart } from "./jakartaTime";
import type { CalendarEvent } from "./calendarLogic";

/** The last day of an event; older entries had only one date. */
export const endDateOf = (event: Pick<CalendarEvent, "date" | "endDate">) => event.endDate || event.date;

/** Events lasting all day, or across more than one day, are drawn as bars rather than in the hour grid. */
export const isBar = (event: Pick<CalendarEvent, "date" | "endDate" | "allDay">) => Boolean(event.allDay) || endDateOf(event) > event.date;

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function sortRange(a: string, b: string): [string, string] {
  return a <= b ? [a, b] : [b, a];
}

export function covers(event: Pick<CalendarEvent, "date" | "endDate">, date: string) {
  return event.date <= date && date <= endDateOf(event);
}

export type Segment = {
  id: string;
  /** Column inside the row, 0-based. */
  from: number;
  to: number;
  lane: number;
  /** The event carries on before or after this row, so the bar has a flat, open end there. */
  continuesBefore: boolean;
  continuesAfter: boolean;
};

/**
 * Cuts multi-day events into one continuous bar per row of `days` (a week), and stacks bars that
 * overlap into lanes so none hides another.
 */
export function rowSegments(events: { id: string; date: string; endDate?: string }[], days: string[]): Segment[] {
  const first = days[0];
  const last = days[days.length - 1];
  const inRow = events
    .filter((e) => e.date <= last && endDateOf(e) >= first)
    .map((e) => {
      const start = e.date < first ? first : e.date;
      const end = endDateOf(e) > last ? last : endDateOf(e);
      return {
        id: e.id,
        from: daysBetween(first, start),
        to: daysBetween(first, end),
        continuesBefore: e.date < first,
        continuesAfter: endDateOf(e) > last,
      };
    })
    .sort((a, b) => a.from - b.from || b.to - b.from - (a.to - a.from));

  const laneEnds: number[] = [];
  return inRow.map((segment) => {
    let lane = laneEnds.findIndex((end) => end < segment.from);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = segment.to;
    return { ...segment, lane };
  });
}

/** Six weeks, Monday first, covering the month that contains `anyDate`. */
export function monthGrid(anyDate: string) {
  const first = `${anyDate.slice(0, 7)}-01`;
  const start = weekStart(first);
  return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)));
}

export function addMonths(date: string, months: number) {
  const [y, m] = date.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`;
}

export function addYears(date: string, years: number) {
  return `${Number(date.slice(0, 4)) + years}-01-01`;
}
