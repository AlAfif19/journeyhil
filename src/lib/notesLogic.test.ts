import { describe, expect, it } from "vitest";
import { completeDaily, completeWeekly, emptyDaily, sortShopping } from "./notesLogic";

describe("notes", () => {
  it("gives a daily plan three priorities and eight lines", () => {
    const plan = emptyDaily("2026-12-21");
    expect(plan.priorities).toHaveLength(3);
    expect(plan.plan).toHaveLength(8);
  });

  it("keeps what was written and fills in missing lines", () => {
    const plan = completeDaily({ priorities: ["laporan"], notes: "bawa jas lab" }, "2026-12-21");
    expect(plan.priorities).toEqual(["laporan", "", ""]);
    expect(plan.plan).toHaveLength(8);
    expect(plan.notes).toBe("bawa jas lab");
    expect(completeWeekly({ days: ["rapat"] }, "2026-12-21").days).toEqual(["rapat", "", "", "", "", "", ""]);
  });

  it("lists what is still to buy before what is bought", () => {
    const item = (id: string, done: boolean, createdAt: string) => ({ id, data: { text: id, done, createdAt } });
    expect(sortShopping([item("susu", true, "1"), item("roti", false, "3"), item("telur", false, "2")]).map((i) => i.id)).toEqual(["telur", "roti", "susu"]);
  });
});
