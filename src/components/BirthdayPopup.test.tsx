import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { birthdayGift } from "../data/birthday";
import { galleryItems, timelineItems } from "../data/journey";
import { parseMixedText, plainText } from "../lib/mixedText";
import { birthdayFirstImages } from "./BirthdayGate";
import { BirthdayPopup } from "./BirthdayPopup";
import { BirthdayLetter, BirthdaySurprise } from "./BirthdaySurprise";

const photoSources = birthdayGift.photos.map((photo) => photo.src);
const publicFile = (src: string) => join(process.cwd(), "public", src);
const textOf = (markup: string) => markup.replace(/<[^>]+>/g, "");

describe("BirthdayPopup", () => {
  it("starts with a closed gift that needs three taps", () => {
    const markup = renderToStaticMarkup(<BirthdayPopup />);

    expect(birthdayGift.tapsToOpen).toBe(3);
    expect(birthdayGift.tapHints).toHaveLength(3);
    expect(markup).toContain('aria-label="Buka kado"');
    expect(markup).not.toContain(photoSources[0]);
    expect(markup).not.toContain("youtube");
  });

  it("reveals the photos and the song while the letter stays sealed", () => {
    const markup = renderToStaticMarkup(<BirthdaySurprise round={0} isShown onClose={() => undefined} />);

    expect(markup).toContain(birthdayGift.title);
    expect(textOf(markup)).toContain("today is ur day, always happy");
    for (const src of photoSources) expect(markup).toContain(src);
    expect(markup).toContain(birthdayGift.song.youtubeId);
    expect(markup).toContain("loop=1");
    expect(markup).toContain('aria-label="Buka surat"');
    expect(markup).not.toContain("birthday-paper");
  });

  it("writes the whole letter on the paper", () => {
    const text = textOf(renderToStaticMarkup(<BirthdayLetter />));

    expect(text).toContain("Selamat ulang tahun, Hilfia Qisthi Amalia.");
    for (const paragraph of birthdayGift.letter) expect(text).toContain(plainText(paragraph));
    expect(text).toContain("i lop u, hari ini dan seterusnya");
  });

  it("mixes two fonts inside one sentence", () => {
    expect(parseMixedText("a *b* _c_")).toEqual([
      { text: "a ", style: "plain" },
      { text: "b", style: "script" },
      { text: " ", style: "plain" },
      { text: "c", style: "pixel" },
    ]);
  });

  it("uses files that exist in public", () => {
    for (const src of [birthdayGift.sprite, birthdayGift.envelopeSprite, ...birthdayGift.paper, ...photoSources]) {
      expect(existsSync(publicFile(src)), src).toBe(true);
    }
    expect(birthdayFirstImages).toEqual([birthdayGift.sprite, ...photoSources]);
  });

  it("keeps the gift out of the page HTML until the birthday", () => {
    const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
    for (const src of birthdayFirstImages) expect(html).not.toContain(src);
  });

});

describe("site photos", () => {
  it("keeps every gallery and timeline photo small enough to load on a phone", () => {
    const sources = [
      ...galleryItems.filter((item) => item.kind !== "video").map((item) => item.src),
      ...timelineItems.map((item) => item.image),
    ];
    for (const src of sources) expect(statSync(publicFile(src)).size, src).toBeLessThan(600_000);
  });

  it("has a cover for every gallery video", () => {
    for (const item of galleryItems.filter((entry) => entry.kind === "video")) {
      const name = item.src.split("/").at(-1)?.replace(".mp4", "");
      expect(existsSync(publicFile(`/assets/posters/${name}-poster.webp`)), item.src).toBe(true);
    }
  });
});
