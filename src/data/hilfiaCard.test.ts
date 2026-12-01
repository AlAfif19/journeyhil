import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ageOn, hilfiaCard, hilfiaSeasons, photoFocus, photoStage, photoStats, photoThumb, videoPoster } from "./hilfiaCard";
import { galleryItems } from "./journey";

const exists = (src: string) => existsSync(join(process.cwd(), "public", src));

describe("hilfia card", () => {
  it("levels up on the birthday", () => {
    expect(ageOn(new Date(2026, 11, 5))).toBe(22);
    expect(ageOn(new Date(2026, 11, 6))).toBe(23);
    expect(ageOn(new Date(2027, 0, 1))).toBe(23);
  });

  it("uses images that exist", () => {
    const images = [
      hilfiaCard.avatar,
      hilfiaCard.hero,
      ...hilfiaCard.visitors,
      ...hilfiaCard.badges.map((badge) => badge.image),
      ...hilfiaCard.favorites.map((favorite) => favorite.image),
    ];
    for (const src of images) expect(exists(src), src).toBe(true);
  });

  it("gives every season three circles and a six-sided radar", () => {
    for (const season of hilfiaSeasons) {
      expect(season.circles).toHaveLength(3);
      expect(season.radar).toHaveLength(6);
      for (const axis of season.radar) expect(axis.value).toBeLessThanOrEqual(100);
    }
  });

  it("lifts every photo whose subject would sit behind the caption", () => {
    expect(galleryItems.filter((item) => photoFocus(item) !== undefined)).toHaveLength(12);
  });

  it("gives every gallery item a thumbnail and stable stats", () => {
    for (const item of galleryItems) {
      expect(exists(photoThumb(item)), item.src).toBe(true);
      if (item.kind !== "video") expect(exists(photoStage(item)), item.src).toBe(true);
      if (item.kind === "video") expect(exists(videoPoster(item)), item.src).toBe(true);
      expect(photoStats(item)).toEqual(photoStats(item));
    }
    expect(new Set(galleryItems.map((item) => item.src)).size).toBe(galleryItems.length);
  });
});
