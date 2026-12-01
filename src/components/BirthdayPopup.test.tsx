import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { birthdayGift } from "../data/birthday";
import { BirthdayPopup, BirthdaySurprise } from "./BirthdayPopup";

describe("BirthdayPopup", () => {
  it("starts with a closed gift and keeps the surprise hidden", () => {
    const markup = renderToStaticMarkup(<BirthdayPopup />);

    expect(markup).toContain('aria-label="Buka kado"');
    expect(markup).not.toContain(birthdayGift.title);
    expect(markup).not.toContain(birthdayGift.photos[0].src);
  });

  it("reveals every photo and the birthday words", () => {
    const markup = renderToStaticMarkup(<BirthdaySurprise onClose={() => undefined} />);

    expect(markup).toContain(birthdayGift.title);
    expect(markup).toContain(birthdayGift.subtitle);
    for (const photo of birthdayGift.photos) expect(markup).toContain(photo.src);
    for (const paragraph of birthdayGift.letter) expect(markup).toContain(paragraph);
  });

  it("uses files that exist in public", () => {
    for (const src of [birthdayGift.sprite, ...birthdayGift.photos.map((photo) => photo.src)]) {
      expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
    }
  });

  it("preloads every popup image ahead of the page", () => {
    const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
    for (const src of [birthdayGift.sprite, ...birthdayGift.photos.map((photo) => photo.src)]) {
      expect(html).toContain(`href="${src}"`);
    }
  });
});
