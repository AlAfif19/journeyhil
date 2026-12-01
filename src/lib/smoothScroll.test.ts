import { describe, expect, it } from "vitest";
import { easeInOutSine, scrollDuration } from "./smoothScroll";

describe("smooth scroll", () => {
  it("starts and ends exactly on the edges", () => {
    expect(easeInOutSine(0)).toBe(0);
    expect(easeInOutSine(0.5)).toBeCloseTo(0.5);
    expect(easeInOutSine(1)).toBe(1);
  });

  it("takes longer for far sections without dragging on", () => {
    expect(scrollDuration(100)).toBe(800);
    expect(scrollDuration(-3000)).toBeCloseTo(1200);
    expect(scrollDuration(20000)).toBe(2400);
  });
});
