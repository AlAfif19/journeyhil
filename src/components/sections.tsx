import { ArrowDown, Gamepad2, NotebookPen, Sparkles } from "lucide-react";
import { assetPaths } from "../data/assets";
import {
  storyBeats,
  themeOverlays,
  timelineItems,
  type ThemeKey,
} from "../data/journey";
import { GalleryBrowser } from "./GalleryBrowser";

const themeCopy: Record<ThemeKey, { label: string; storyTitle: string; timelineTitle: string }> = {
  magical: {
    label: "Magical Kuromi Journey",
    storyTitle: "A constellation of little memories",
    timelineTitle: "Journey phases",
  },
  pixel: {
    label: "Pixel Kuromi House Adventure",
    storyTitle: "Quest log",
    timelineTitle: "Level map",
  },
  scrapbook: {
    label: "Elegant Scrapbook Kuromi",
    storyTitle: "Diary notes",
    timelineTitle: "Saved pages",
  },
};

export function HeroSection({ theme }: { theme: ThemeKey }) {
  return (
    <section className="hero-section" id="top">
      <DecorativeOverlays theme={theme} area="hero" />
      <div className="hero-copy">
        <span className="theme-kicker">
          <Sparkles aria-hidden="true" size={18} />
          {themeCopy[theme].label}
        </span>
        <h1>Journey of Hilfia Qisthi Amalia</h1>
        <p>A beautiful story of growth and memories</p>
        <div className="hero-actions">
          <a href="#journey">
            <ArrowDown aria-hidden="true" size={18} />
            Explore journey
          </a>
          <a href="#game">
            <Gamepad2 aria-hidden="true" size={18} />
            Play Kuromi game
          </a>
          <a href="/planner">
            <NotebookPen aria-hidden="true" size={18} />
            Kuromi planner
          </a>
        </div>
      </div>
      <figure className="hero-photo-frame">
        <img src={assetPaths.photos.hero} alt="Hilfia Qisthi Amalia in a black outfit" decoding="async" />
      </figure>
    </section>
  );
}

export function StorySection({ theme }: { theme: ThemeKey }) {
  return (
    <section className="section-wrap story-section" id="journey">
      <div className="section-heading">
        <span>{themeCopy[theme].storyTitle}</span>
        <h2>How the story grew closer</h2>
      </div>
      <div className="story-list">
        {storyBeats.map((beat, index) => (
          <article key={beat} className="story-note">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <p>{beat}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function TimelineSection({ theme }: { theme: ThemeKey }) {
  return (
    <section className="section-wrap timeline-section" id="timeline" data-theme={theme}>
      <div className="section-heading">
        <span>{themeCopy[theme].timelineTitle}</span>
        <h2>From school, campus, organizations, and memories</h2>
      </div>
      <div className="timeline-path">
        {timelineItems.map((item, index) => (
          <article className={`timeline-event timeline-event-${index + 1}`} key={`${item.phase}-${item.title}`}>
            <div className="timeline-node">
              <span>{index + 1}</span>
            </div>
            <figure className={`timeline-media timeline-media-${index + 1}`}>
              <img src={item.image} alt={`Dokumentasi ${item.title}`} loading="lazy" decoding="async" />
            </figure>
            <div className="timeline-copy">
              <span>{item.phase}</span>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function GallerySection({ theme }: { theme: ThemeKey }) {
  return (
    <section className="section-wrap gallery-section" id="gallery">
      <DecorativeOverlays theme={theme} area="gallery" />
      <div className="section-heading">
        <span>{theme === "scrapbook" ? "Polaroid memories" : theme === "pixel" ? "Inventory album" : "Floating gallery"}</span>
        <h2>Photos, activities, and saved assets in one story wall</h2>
      </div>
      <GalleryBrowser />
    </section>
  );
}

function DecorativeOverlays({ theme, area }: { theme: ThemeKey; area: "hero" | "gallery" }) {
  return (
    <div className={`decorative-overlays decorative-overlays-${area}`} aria-hidden="true">
      {themeOverlays[theme].map((src, index) => (
        <img
          className={`overlay-asset overlay-asset-${index + 1}`}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          key={`${src}-${area}`}
        />
      ))}
    </div>
  );
}
