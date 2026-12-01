import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { journeyProfile } from "../data/journey";
import { HilfiaCardSection } from "./HilfiaCard";

describe("HilfiaCardSection", () => {
  it("keeps everything the About section used to show", () => {
    const markup = renderToStaticMarkup(<HilfiaCardSection />);

    expect(markup).toContain('id="about"');
    for (const fact of [
      journeyProfile.name,
      journeyProfile.city,
      journeyProfile.birthDate,
      journeyProfile.instagram,
      journeyProfile.favoriteGame,
      journeyProfile.favoriteCharacter,
      journeyProfile.hobby,
      ...journeyProfile.favorites,
    ]) {
      expect(markup).toContain(fact);
    }
  });
});
