import { describe, expect, it } from "vitest";
import { addMonths, covers, daysBetween, isBar, monthGrid, rowSegments, sortRange } from "./calendarRange";

const week = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"];

describe("calendar ranges", () => {
  it("tells bars from timed events", () => {
    expect(isBar({ date: "2026-12-21", endDate: "2026-12-23" })).toBe(true);
    expect(isBar({ date: "2026-12-21", allDay: true })).toBe(true);
    expect(isBar({ date: "2026-12-21", endDate: "2026-12-21" })).toBe(false);
    expect(isBar({ date: "2026-12-21" })).toBe(false);
  });

  it("draws a multi-day event as one bar across the days it covers", () => {
    const [bar] = rowSegments([{ id: "kkn", date: "2026-12-22", endDate: "2026-12-25" }], week);
    expect(bar).toEqual({ id: "kkn", from: 1, to: 4, lane: 0, continuesBefore: false, continuesAfter: false });
  });

  it("marks a bar that carries on into the next or previous week", () => {
    const [bar] = rowSegments([{ id: "libur", date: "2026-12-19", endDate: "2027-01-03" }], week);
    expect(bar).toMatchObject({ from: 0, to: 6, continuesBefore: true, continuesAfter: true });
  });

  it("stacks overlapping bars and reuses a free lane", () => {
    const bars = rowSegments(
      [
        { id: "a", date: "2026-12-21", endDate: "2026-12-23" },
        { id: "b", date: "2026-12-22", endDate: "2026-12-24" },
        { id: "c", date: "2026-12-25", endDate: "2026-12-26" },
      ],
      week,
    );
    const lane = Object.fromEntries(bars.map((b) => [b.id, b.lane]));
    expect(lane).toEqual({ a: 0, b: 1, c: 0 });
  });

  it("builds a six-week month starting on Monday", () => {
    const grid = monthGrid("2026-12-15");
    expect(grid).toHaveLength(6);
    expect(grid[0][0]).toBe("2026-11-30");
    expect(grid.flat()).toContain("2026-12-31");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-01");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-01");
  });

  it("works with ranges dragged backwards", () => {
    expect(sortRange("2026-12-25", "2026-12-22")).toEqual(["2026-12-22", "2026-12-25"]);
    expect(daysBetween("2026-12-22", "2026-12-25")).toBe(3);
    expect(covers({ date: "2026-12-22", endDate: "2026-12-25" }, "2026-12-24")).toBe(true);
    expect(covers({ date: "2026-12-22", endDate: "2026-12-25" }, "2026-12-26")).toBe(false);
  });
});
