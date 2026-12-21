export type NoteLabel = "penting" | "pengingat" | "todo" | "catatan";

export const noteLabels: { id: NoteLabel; label: string }[] = [
  { id: "penting", label: "Penting" },
  { id: "pengingat", label: "Pengingat" },
  { id: "todo", label: "To do" },
  { id: "catatan", label: "Catatan" },
];

export type DailyPlan = { type: "daily"; date: string; priorities: string[]; plan: string[]; notes: string };
export type WeeklyPlan = { type: "weekly"; week: string; days: string[] };
export type ShoppingItem = { text: string; done: boolean; createdAt: string };
export type Note = { title: string; body: string; label: NoteLabel; createdAt: string };

export const dailySlots = 8;

export function emptyDaily(date: string): DailyPlan {
  return { type: "daily", date, priorities: ["", "", ""], plan: Array(dailySlots).fill(""), notes: "" };
}

export function emptyWeekly(week: string): WeeklyPlan {
  return { type: "weekly", week, days: Array(7).fill("") };
}

/** Fills in fields missing from an older or partial entry, so the form always has every line. */
export function completeDaily(value: Partial<DailyPlan> | undefined, date: string): DailyPlan {
  const base = emptyDaily(date);
  return {
    ...base,
    ...value,
    priorities: base.priorities.map((_, i) => value?.priorities?.[i] ?? ""),
    plan: base.plan.map((_, i) => value?.plan?.[i] ?? ""),
  };
}

export function completeWeekly(value: Partial<WeeklyPlan> | undefined, week: string): WeeklyPlan {
  const base = emptyWeekly(week);
  return { ...base, ...value, days: base.days.map((_, i) => value?.days?.[i] ?? "") };
}

/** Open items first, oldest first, so the list reads like a written shopping list. */
export function sortShopping<T extends { data: ShoppingItem }>(items: T[]) {
  return [...items].sort((a, b) => Number(a.data.done) - Number(b.data.done) || a.data.createdAt.localeCompare(b.data.createdAt));
}
