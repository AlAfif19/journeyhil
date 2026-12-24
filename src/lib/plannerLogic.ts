import { addDays, toMinutes, weekStart } from "./jakartaTime";
import type { PlannerRecord } from "./plannerStore";

export type ClassType = "kuliah" | "asisten" | "lainnya";

export type ScheduleEntry = {
  /** 0 = Senin … 6 = Minggu */
  day: number;
  start: string;
  end: string;
  subject: string;
  room: string;
  type: ClassType;
};

export type TodoEntry = {
  text: string;
  done: boolean;
  due: string;
  createdAt: string;
};

export type HabitEntry = {
  name: string;
  /** Dates (YYYY-MM-DD) the habit was done. */
  checks: string[];
  createdAt: string;
};

export const scheduleDays = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
export const weekDays = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function scheduleForDay(records: PlannerRecord<ScheduleEntry>[], day: number) {
  return records.filter((r) => r.data.day === day).sort((a, b) => toMinutes(a.data.start) - toMinutes(b.data.start));
}

/** The class happening right now on `day`, if any. */
export function isOngoing(entry: ScheduleEntry, weekday: number, minutes: number) {
  return entry.day === weekday && toMinutes(entry.start) <= minutes && minutes < toMinutes(entry.end);
}

export type TodoSort = "tenggat" | "terbaru" | "terlama" | "az";

export function sortTodos(records: PlannerRecord<TodoEntry>[], sort: TodoSort = "tenggat") {
  if (sort === "terbaru") return [...records].sort((a, b) => b.data.createdAt.localeCompare(a.data.createdAt));
  if (sort === "terlama") return [...records].sort((a, b) => a.data.createdAt.localeCompare(b.data.createdAt));
  if (sort === "az") return [...records].sort((a, b) => a.data.text.localeCompare(b.data.text, "id"));
  return [...records].sort((a, b) => {
    if (a.data.done !== b.data.done) return a.data.done ? 1 : -1;
    if (a.data.due !== b.data.due) return !a.data.due ? 1 : !b.data.due ? -1 : a.data.due.localeCompare(b.data.due);
    return a.data.createdAt.localeCompare(b.data.createdAt);
  });
}

export function weekDates(anyDate: string) {
  const monday = weekStart(anyDate);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

export function toggleCheck(habit: HabitEntry, date: string): HabitEntry {
  const checks = habit.checks.includes(date) ? habit.checks.filter((d) => d !== date) : [...habit.checks, date].sort();
  return { ...habit, checks };
}

/** Days in a row up to today; a habit not done yet today still counts yesterday's run. */
export function streak(habit: HabitEntry, today: string) {
  const done = new Set(habit.checks);
  let day = done.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (done.has(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}
