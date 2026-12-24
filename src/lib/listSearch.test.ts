import { describe, expect, it } from "vitest";
import { matchesQuery } from "./listSearch";
import { sortTodos, type TodoEntry } from "./plannerLogic";
import type { PlannerRecord } from "./plannerStore";

describe("list search", () => {
  it("finds every word anywhere, ignoring case and accents", () => {
    expect(matchesQuery("lap prakt", "Laporan praktikum bab 2")).toBe(true);
    expect(matchesQuery("KAFE", "ngopi di Kafé")).toBe(true);
    expect(matchesQuery("rapat dpm", "Rapat HMTL")).toBe(false);
    expect(matchesQuery("  ", "apa saja")).toBe(true);
    expect(matchesQuery("leila", "Laut Bercerita", undefined, "Leila S. Chudori")).toBe(true);
  });

  it("sorts to-dos by the chosen order", () => {
    const todo = (id: string, text: string, createdAt: string): PlannerRecord<TodoEntry> => ({ id, kind: "todo", data: { text, done: false, due: "", createdAt }, deleted: false, updatedAt: "" });
    const list = [todo("b", "Beli susu", "2"), todo("a", "Antar berkas", "3"), todo("c", "Cuci baju", "1")];
    expect(sortTodos(list, "terbaru").map((r) => r.id)).toEqual(["a", "b", "c"]);
    expect(sortTodos(list, "terlama").map((r) => r.id)).toEqual(["c", "b", "a"]);
    expect(sortTodos(list, "az").map((r) => r.id)).toEqual(["a", "b", "c"]);
  });
});
