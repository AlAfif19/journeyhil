import { describe, expect, it } from "vitest";
import { hourAt, layoutDay, plusHour } from "./calendarLogic";

describe("calendar layout", () => {
  it("places an event by its time within 06:00–22:00", () => {
    const [placed] = layoutDay([{ id: "a", start: "06:00", end: "14:00" }]);
    expect(placed).toMatchObject({ top: 0, height: 50, lane: 0, lanes: 1 });
  });

  it("puts overlapping events side by side and leaves separate ones full width", () => {
    const placed = layoutDay([
      { id: "kuliah", start: "08:00", end: "10:00" },
      { id: "rapat", start: "09:00", end: "11:00" },
      { id: "makan", start: "12:00", end: "13:00" },
    ]);
    const byId = Object.fromEntries(placed.map((p) => [p.id, p]));
    expect(byId.kuliah).toMatchObject({ lane: 0, lanes: 2 });
    expect(byId.rapat).toMatchObject({ lane: 1, lanes: 2 });
    expect(byId.makan).toMatchObject({ lane: 0, lanes: 1 });
  });

  it("reuses a lane once it is free again", () => {
    const placed = layoutDay([
      { id: "a", start: "08:00", end: "12:00" },
      { id: "b", start: "08:30", end: "09:00" },
      { id: "c", start: "10:00", end: "11:00" },
    ]);
    expect(placed.find((p) => p.id === "c")?.lane).toBe(1);
  });

  it("keeps very short or late events visible", () => {
    const [late] = layoutDay([{ id: "x", start: "23:00", end: "23:30" }]);
    expect(late.top + late.height).toBeLessThanOrEqual(100.01);
    expect(late.height).toBeGreaterThan(0);
  });

  it("turns a tap into an hour", () => {
    expect(hourAt(0)).toBe("06:00");
    expect(hourAt(0.5)).toBe("14:00");
    expect(hourAt(1)).toBe("21:00");
    expect(plusHour("21:00")).toBe("22:00");
    expect(plusHour("23:30")).toBe("23:59");
  });
});
