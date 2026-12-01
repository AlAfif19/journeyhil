import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { photoStage, photoThumb } from "../data/hilfiaCard";
import { galleryItems } from "../data/journey";
import { GallerySection } from "./sections";

describe("GallerySection", () => {
  it("shows the first photo large and every photo as a lazy thumbnail", () => {
    const markup = renderToStaticMarkup(<GallerySection theme="magical" />);

    expect(markup).not.toContain("More memories");
    expect(markup).not.toContain("gallery-load-more");
    expect(markup).toContain('loading="lazy"');
    expect(markup).toContain(photoStage(galleryItems[0]));
    expect(markup).not.toContain(`src="${photoStage(galleryItems[1])}"`);
    for (const item of galleryItems) expect(markup).toContain(photoThumb(item));
  });
});
