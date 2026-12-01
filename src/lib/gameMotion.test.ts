import { describe, expect, it } from "vitest";
import { spotFor, walkDirection, walkDuration } from "./gameMotion";

describe("Kuromi walking", () => {
  it("faces the way it is heading from any spot", () => {
    const bath = spotFor("bath", false);
    const bed = spotFor("bed", false);
    const home = spotFor("home", false);

    expect(walkDirection(home, bed)).toBe("left");
    expect(walkDirection(bath, home)).toBe("left");
    expect(walkDirection(bed, home)).toBe("right");
    expect(walkDirection(bed, bath)).toBe("right");
  });

  it("walks longer for farther spots and not at all when already there", () => {
    const home = spotFor("home", false);

    expect(walkDuration(home, home)).toBe(0);
    expect(walkDuration(spotFor("bed", false), spotFor("bath", false))).toBeGreaterThan(walkDuration(home, spotFor("bed", false)));
    expect(walkDuration({ x: 0, y: 0 }, { x: 100, y: 100 })).toBe(2400);
  });

  it("uses the narrow-screen spots only on narrow screens", () => {
    expect(spotFor("bed", true).x).toBe(21);
    expect(spotFor("bed", false).x).toBe(31);
    expect(spotFor("toy", true)).toEqual(spotFor("toy", false));
  });
});
