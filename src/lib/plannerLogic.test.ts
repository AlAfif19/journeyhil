import { describe, expect, it } from "vitest";
import { addDays, jakartaNow, weekStart } from "./jakartaTime";
import { isOngoing, scheduleForDay, sortTodos, streak, toggleCheck, weekDates, type ScheduleEntry, type TodoEntry } from "./plannerLogic";
import type { PlannerRecord } from "./plannerStore";

const record = <T,>(id: string, data: T): PlannerRecord<T> => ({ id, kind: "todo", data, deleted: false, updatedAt: "2026-12-21T00:00:00Z" });

describe("Bandung time", () => {
  it("uses WIB even when the device is elsewhere", () => {
    // 20 Dec 18:30 UTC is already Monday 21 Dec 01:30 in Bandung.
    expect(jakartaNow(new Date("2026-12-20T18:30:00Z"))).toEqual({ date: "2026-12-21", weekday: 0, minutes: 90 });
  });

  it("finds the Monday of any week", () => {
    expect(weekStart("2026-12-27")).toBe("2026-12-21");
    expect(weekStart("2026-12-21")).toBe("2026-12-21");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(weekDates("2026-12-23")).toHaveLength(7);
  });
});

describe("schedule", () => {
  const entry = (day: number, start: string, end: string): ScheduleEntry => ({ day, start, end, subject: "x", room: "", type: "kuliah" });

  it("orders a day's classes by start time", () => {
    const list = [record("b", entry(0, "13:00", "14:40")), record("a", entry(0, "07:30", "09:10")), record("c", entry(1, "08:00", "09:00"))];
    expect(scheduleForDay(list, 0).map((r) => r.id)).toEqual(["a", "b"]);
  });

  it("marks only the class happening now", () => {
    const now = 8 * 60;
    expect(isOngoing(entry(0, "07:30", "09:10"), 0, now)).toBe(true);
    expect(isOngoing(entry(0, "07:30", "08:00"), 0, now)).toBe(false);
    expect(isOngoing(entry(1, "07:30", "09:10"), 0, now)).toBe(false);
  });
});

describe("to-do", () => {
  it("puts open tasks first, nearest due date on top", () => {
    const todo = (text: string, done: boolean, due: string, createdAt: string): TodoEntry => ({ text, done, due, createdAt });
    const list = [
      record("done", todo("selesai", true, "2026-12-01", "1")),
      record("later", todo("nanti", false, "2026-12-30", "2")),
      record("none", todo("tanpa tanggal", false, "", "3")),
      record("soon", todo("besok", false, "2026-12-22", "4")),
    ];
    expect(sortTodos(list).map((r) => r.id)).toEqual(["soon", "later", "none", "done"]);
  });
});

describe("habit", () => {
  const habit = { name: "Minum air", checks: ["2026-12-18", "2026-12-19", "2026-12-20"], createdAt: "" };

  it("counts the run up to yesterday until today is ticked", () => {
    expect(streak(habit, "2026-12-21")).toBe(3);
    expect(streak(toggleCheck(habit, "2026-12-21"), "2026-12-21")).toBe(4);
    expect(streak(habit, "2026-12-23")).toBe(0);
  });

  it("ticks and unticks a day", () => {
    expect(toggleCheck(toggleCheck(habit, "2026-12-21"), "2026-12-21").checks).toEqual(habit.checks);
  });
});
